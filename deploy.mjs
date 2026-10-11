/* ==========================================================================
   Выкладка сайта на Vercel.
   С 26.09.2026 новый сайт — основной: проект pari-residence (домен pari-residence.uz).
     npm run deploy            → pari-residence (pari-residence.uz, боевой)
     npm run deploy -- redesign → pari-redesign (pari-redesign.vercel.app, проверочный)
   Шаги:
     1. astro build → dist/
     2. в папку выкладки (временная, вне git) кладутся dist + deploy/api, deploy/lib (приём заявок
        /api/lead → Telegram), deploy/vercel.json (редиректы старых адресов, заголовки)
        и привязка к выбранному проекту (.vercel/project.json)
     3. vercel deploy --prod
   Откат боевого сайта: npx vercel@62 rollback (в папке выкладки, см. OUT) или «Instant Rollback» в Vercel.
   Токен бота и чат — только в настройках проекта на Vercel: TG_BOT_TOKEN, TG_CHAT_ID.
   ========================================================================== */
import { cpSync, rmSync, mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ORG = 'team_peBhgONrylKUaeJNzNPKMYEc';
const PROJECTS = {
  main: { projectId: 'prj_51JNt5vtSlL5vFeBFzBF6pfGVPYU', projectName: 'pari-residence' },
  redesign: { projectId: 'prj_f8ngDcm8Njd737kixww0UvrgMbbF', projectName: 'pari-redesign' },
};
const target = PROJECTS[process.argv[2] || 'main'];
if (!target) throw new Error('Цель: main или redesign');

/* папка выкладки — ВНЕ репозитория (11.10.2026): из папки внутри git Vercel CLI прикладывает данные коммита, и с 11.10
   Vercel ставит такую сборку в «Blocked» — «the commit author doesn't have permission» (автор коммитов в git —
   не участник проекта на Vercel), CLI ждёт без конца. Выкладывает при этом вход Vercel CLI владельца — у него права есть */
const OUT = join(tmpdir(), `pari-deploy-${process.argv[2] || 'main'}`);
execSync('npx astro build', { stdio: 'inherit' });
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
cpSync('dist', OUT, { recursive: true });
for (const x of ['api', 'lib', 'vercel.json']) {
  if (existsSync(`deploy/${x}`)) cpSync(`deploy/${x}`, `${OUT}/${x}`, { recursive: true });
}
mkdirSync(`${OUT}/.vercel`);
writeFileSync(`${OUT}/.vercel/project.json`, JSON.stringify({ ...target, orgId: ORG }));
console.log(`→ ${target.projectName}`);
/* версия Vercel CLI закреплена (62). С 09–10.10.2026 «deploy --prod» отвечает «Not authorized» при рабочем входе,
   а обычная выкладка и promote проходят: сначала предварительная сборка, затем она становится основной */
/* не ждать без конца, если Vercel снова поставит сборку в очередь или «Blocked» */
const res = execSync('npx --yes vercel@62 deploy --yes', { cwd: OUT, encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'], timeout: 15 * 60e3 });
const url = (res.match(/https:\/\/[^\s"]+\.vercel\.app/g) || []).pop();
if (!url) throw new Error('Не нашёл адрес сборки в ответе Vercel');
console.log('сборка:', url);
execSync(`npx --yes vercel@62 promote ${url} --yes`, { cwd: OUT, stdio: 'inherit', timeout: 10 * 60e3 });
