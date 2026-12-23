// Older groups use a plain JSON array. Compress only large results, losslessly,
// so a 512-person tournament does not exceed D1's single-value storage limit.
const packedPrefix='gz1:';
export async function packRounds(rounds) {
  const json=JSON.stringify(rounds);
  const bytes=new TextEncoder().encode(json);
  if(bytes.length<=1000000)return json;
  const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
  const packed=new Uint8Array(await new Response(stream).arrayBuffer());
  let binary='';
  for(let i=0;i<packed.length;i+=16384)binary+=String.fromCharCode(...packed.subarray(i,i+16384));
  const value=packedPrefix+btoa(binary);
  return value;
}
export async function readRounds(value) {
  if(!value.startsWith(packedPrefix))return JSON.parse(value);
  const bytes=Uint8Array.from(atob(value.slice(packedPrefix.length)),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(stream).text());
}
