// Validador del Arcade Murciano: el agente DEBE ejecutarlo antes de publicar.
// Uso: node scripts/validar.mjs   → sale con código 1 si algo falla.
import { readFileSync, existsSync, statSync } from 'node:fs';

const errores = [];
const { juegos } = JSON.parse(readFileSync('games.json', 'utf8'));
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const campos = ['id', 'numero', 'fecha', 'titulo', 'descripcion', 'tema', 'dato', 'genero', 'mecanica', 'controles', 'emoji', 'color', 'ruta'];

// 1. Campos obligatorios y valores únicos (no se repite id, título, tema cultural, número ni fecha)
const unicos = { id: new Set(), titulo: new Set(), tema: new Set(), numero: new Set(), fecha: new Set() };
for (const j of juegos) {
  for (const c of campos) if (j[c] === undefined || j[c] === '') errores.push(`"${j.id}": falta el campo ${c}`);
  for (const k of Object.keys(unicos)) {
    const v = norm(j[k]);
    if (unicos[k].has(v)) errores.push(`Repetido: ${k} = "${j[k]}"`);
    unicos[k].add(v);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(j.fecha)) errores.push(`"${j.id}": fecha con formato incorrecto (AAAA-MM-DD)`);

  // 2. El archivo del juego existe y cumple las reglas
  const archivo = `${j.ruta.replace(/\/$/, '')}/index.html`;
  if (!existsSync(archivo)) { errores.push(`"${j.id}": no existe ${archivo}`); continue; }
  const html = readFileSync(archivo, 'utf8');
  if (statSync(archivo).size > 150_000) errores.push(`"${j.id}": el archivo supera 150 KB`);
  if (j.numero > 1 && !html.includes('href="/"')) errores.push(`"${j.id}": falta el enlace "Volver al arcade"`);
  if (/<script[^>]+src="https?:/i.test(html)) errores.push(`"${j.id}": usa scripts externos (prohibido)`);
}

// 3. Números consecutivos 1..N
const nums = juegos.map(j => j.numero).sort((a, b) => a - b);
nums.forEach((n, i) => n !== i + 1 && errores.push(`Números no consecutivos: esperaba ${i + 1}, hay ${n}`));

// 4. La mecánica no puede repetirse en los últimos 7 juegos (variedad)
const orden = [...juegos].sort((a, b) => a.numero - b.numero);
orden.forEach((j, i) => {
  const previos = orden.slice(Math.max(0, i - 7), i).map(p => norm(p.mecanica));
  if (previos.includes(norm(j.mecanica))) errores.push(`"${j.id}": repite la mecánica "${j.mecanica}" de los últimos 7 juegos`);
});

if (errores.length) { console.error('❌ Validación fallida:\n- ' + errores.join('\n- ')); process.exit(1); }
console.log(`✅ ${juegos.length} juegos válidos, sin repeticiones.`);
