// 写真ごとの、縦横の比、題字、狭い画面で残す所（0が左はし、1が右はし）
type B = { ar: number; alt: string; ji?: string; sma?: string; mae?: string; ink?: string; fx?: number; by?: number };
export const BUTAI: Record<string, B> = {
  taiikukan: { ar: 1.5, ji: 'taiikukan', ink: '#fff', by: .42, alt: 'だれもいない体育館。水色の壁にはしご、床にだいだい色の畳' },
  minato: { ar: 1800 / 1227, ji: 'minato', sma: 'minato-s', mae: 'minato-mae', by: .85, alt: '岸に並ぶ黄色いクレーン。人はいない' },
  hanger: { ar: 1.5, alt: '服が一着もかかっていない、木のハンガーの列' },
  pan: { ar: 1.5, ji: 'pan', ink: '#f6e6c6', fx: 88, alt: '暗い棚の三段に並んだ焼きたてのパン' },
  ring: { ar: 1.5, ji: 'ring', ink: '#fff', fx: 56, alt: '地下のボクシングのリング。赤い床に青いロープ' },
  koya: { ar: 1.45, ji: 'koya', ink: '#1d2a35', fx: 22, alt: '湖のそばに立つ赤い板の小屋。戸が少し開いている' },
};
