import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
const local=resolve('.data/panda-model/runtime/ollama'),binary=existsSync(local)?local:'ollama';
const child=spawn(binary,['serve'],{stdio:'inherit',env:{...process.env,OLLAMA_HOST:'127.0.0.1:11434',OLLAMA_MODELS:resolve('.data/panda-model/models')}});
child.on('error',e=>{console.error('Ollama ishga tushmadi:',e.message);process.exitCode=1});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
child.on('exit',code=>{process.exitCode=code||0});
