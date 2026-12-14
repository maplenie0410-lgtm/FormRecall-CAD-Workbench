import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const home = process.env.FORMRECALL_HOME || path.join(root, '..', 'FormRecall-0.3.1');
const base = path.join(home, 'runtime', 'base');
const host = path.join(base, 'formrecall-engine-host.exe');
const dlls = path.join(base, 'occt-runtime', 'install', 'win64', 'vc14', 'bin');

export async function buildProject(project) {
  const sourceText = typeof project === 'string' ? project : JSON.stringify(project);
  const definition = JSON.parse(sourceText);
  if (!definition || definition.format !== 'ai-modeler' || !Array.isArray(definition.cadplan?.features) || definition.cadplan.features.length > 2000) {
    throw new Error('请选择有效的 FormRecall .aimodel 文件。');
  }
  const data = await fs.mkdtemp(path.join(os.tmpdir(), 'formrecall-workbench-'));
  let engine;
  try {
    const source = path.join(data, 'input.aimodel');
    await fs.writeFile(source, sourceText.replace(/("current_path"\s*:\s*)"(?:[^"\\]|\\.)*"/, '$1""'), 'utf8');
    const env = { ...process.env };
    const pathKey = Object.keys(env).find(key => key.toLowerCase() === 'path') || 'Path';
    env[pathKey] = `${dlls}${path.delimiter}${env[pathKey] || ''}`;
    engine = spawn(host, ['--resources', path.join(base, 'app'), '--data', data], { cwd:base, windowsHide:true, env });
    let details = '';
    engine.stderr.on('data', chunk => { details = (details + chunk.toString()).slice(-1500); });
    const result = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('OCCT 在 60 秒内未返回构建结果。')), 60000);
      const finish = (fn, value) => { clearTimeout(timer); fn(value); };
      engine.once('error', error => finish(reject, new Error(`无法启动 FormRecall 引擎（${error.code || error.message}）。`)));
      engine.once('exit', code => finish(reject, new Error(details.trim() || `引擎退出，状态 ${code}。`)));
      engine.stdin.on('error', error => finish(reject, error));
      createInterface({ input:engine.stdout }).on('line', line => {
        let reply;
        try { reply = JSON.parse(line); } catch { return; }
        if (reply.id !== 1) return;
        if (reply.error) finish(reject, new Error(typeof reply.error === 'string' ? reply.error : JSON.stringify(reply.error)));
        else finish(resolve, reply.result);
      });
      engine.stdin.write(`${JSON.stringify({ id:1, method:'active_model_import_project', params:{path:source,confirmed:true} })}\n`);
    });
    const files = {};
    for (const extension of ['glb','stl','obj']) {
      const output = result.output_paths?.[extension];
      if (!output) continue;
      const resolved = await fs.realpath(output);
      const relation = path.relative(await fs.realpath(data), resolved);
      if (relation.startsWith('..') || path.isAbsolute(relation)) throw new Error('引擎输出路径不在本次任务目录内。');
      const info = await fs.stat(resolved);
      if (info.size > 26 * 1024 * 1024) throw new Error('模型超过此工作台的 26 MiB 单文件预览上限。');
      files[extension] = (await fs.readFile(resolved)).toString('base64');
    }
    return { files, geometry:result.geometric_status, stats:result.stats, fingerprint:result.geometry_fingerprint, features:result.features?.length };
  } finally {
    if (engine?.pid && engine.exitCode === null && engine.signalCode === null) {
      await new Promise(resolve => {
        engine.once('close', resolve);
        engine.kill();
      });
    }
    await fs.rm(data, { recursive:true, force:true }).catch(() => {});
  }
}

