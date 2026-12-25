// えらんだ日と人数を、ページをまたいで覚えておく。この画面を閉じると消える
export const oboe = (): [string, string] => { try { const x = sessionStorage.getItem('kurehama')?.match(/^(\d|[12]\d)-([1-6])$/); if (x) return [x[1], x[2]]; } catch {} return ['0', '2']; };
export const oboeru = (h: string, n: string) => { try { sessionStorage.setItem('kurehama', `${h}-${n}`); } catch {} };
