export const R = import.meta.env.BASE_URL.replace(/\/?$/, '/');
// 通りはサイトの2つ上
export const TOORI = R + '../../#sites-street';
export const NAV: [string, string][] = [['kyakushitsu/', '客室'], ['shokuji/', '食事'], ['kannai/', '館内'], ['ayumi/', '歩み'], ['michi/', '道順']];
