// Validador del Arcade Semanal: el agente DEBE ejecutarlo antes de publicar.
// Uso: node scripts/validar.mjs   → sale con código 1 si algo falla.
import { readFileSync, existsSync, statSync } from 'node:fs';

const errores = [];
const { juegos } = JSON.parse(readFileSync('games.json', 'utf8'));
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const campos = ['id', 'titulo', 'descripcion', 'genero', 'mecanica', 'controles', 'emoji', 'color', 'semana', 'fecha', 'ruta'];

const vistos = { id: new Set(), titulo: new Set(), mecanica: new Set(), semana: new Set() };
for (const j of juegos) {
  for (const c of campos) if (j[c] === undefined || j[c] === '') errores.push(`"${j.id}": falta el campo ${c}`);
  for (const k of Object.keys(vistos)) {
    const v = typeof j[k] === 'string' ? norm(j[k]) : j[k];
    if (vistos[k].has(v)) errores.push(`Repetido: ${k} = "${j[k]}"`);
    vistos[k].add(v);
  }
  const archivo = `${j.ruta.replace(/\/$/, '')}/index.html`;
  if (!existsSync(archivo)) errores.push(`"${j.id}": no existe ${archivo}`);
  else {
    const html = readFileSync(archivo, 'utf8');
    if (statSync(archivo).size > 150_000) errores.push(`"${j.id}": el archivo supera 150 KB`);
    if (j.semana > 1 && !html.includes('href="/"')) errores.push(`"${j.id}": falta el enlace "Volver al arcade"`);
    if (/<script[^>]+src="https?:/i.test(html)) errores.push(`"${j.id}": usa scripts externos (prohibido)`);
  }
}
// Las semanas deben ser consecutivas 1..N
const semanas = juegos.map(j => j.semana).sort((a, b) => a - b);
semanas.forEach((s, i) => s !== i + 1 && errores.push(`Semanas no consecutivas: esperaba ${i + 1}, hay ${s}`));

if (errores.length) { console.error('❌ Validación fallida:\n- ' + errores.join('\n- ')); process.exit(1); }
console.log(`✅ ${juegos.length} juegos válidos, sin repeticiones.`);
