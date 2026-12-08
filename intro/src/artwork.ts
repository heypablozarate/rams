const posterBase = import.meta.env.BASE_URL === '/rams/intro/'
  ? '/rams/posters'
  : 'https://lab.pablozarate.com/rams/posters';

export function posterUrl(file: string) {
  return `${posterBase}/${file}`;
}
