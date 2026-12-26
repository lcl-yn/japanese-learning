/** 一条已学过的助词用法。学到新用法时往 particleUsages 追加。 */
export interface ParticleUsage {
  particle: string
  usage: string
  example: string
  bookId: string
  bookName: string
  unit: number
  lesson: number
  section: 'reading' | 'grammar'
}

/** 展示顺序。新助词按五十音插进这份名单。から～まで、も～も跟在对应助词后面。 */
export const particleOrder = [
  'か',
  'が',
  'から',
  'から～まで',
  'で',
  'と',
  'に',
  'ね',
  'の',
  'は',
  'へ',
  'まで',
  'も',
  'も～も',
  'よ',
  'を',
] as const

const BEGINNER_UPPER = {
  bookId: 'beginner-upper',
  bookName: '初级上册',
} as const

function row(
  particle: string,
  usage: string,
  example: string,
  unit: number,
  lesson: number,
  section: 'reading' | 'grammar',
): ParticleUsage {
  return { particle, usage, example, unit, lesson, section, ...BEGINNER_UPPER }
}

/** 五十音图「助词」页的条目。同一助词按课次排列。 */
export const particleUsages: ParticleUsage[] = [
  row('は', '提示主题，读わ', '李さんは中国人です。', 1, 1, 'reading'),
  row('の', '所属、身份', '李さんはJC企画の社員です。', 1, 1, 'reading'),
  row('か', '句末疑问', '林さんは日本人ですか。', 1, 1, 'reading'),
  row('の', '表示所属；后面名词可省略', 'これは日本語の本です。このカメラはスミスさんのです。', 1, 2, 'reading'),
  row('も', '也，表示同样情况', 'あそこもJC企画のビルです。', 1, 3, 'reading'),
  row('が', '存在句的主体', '部屋に机があります。机の上に猫がいます。', 1, 4, 'grammar'),
  row('に', '存在的场所', '売店は駅の外にあります。吉田さんは庭にいます。', 1, 4, 'grammar'),
  row('と', '并列名词', '部屋に机といすがあります。', 1, 4, 'grammar'),
  row('の', '位置关系', '机の上に猫がいます。JRの駅の隣に地下鉄の駅があります。', 1, 4, 'grammar'),
  row('は', '所在句的话题主体', '本は机の上にあります。', 1, 4, 'grammar'),
  row('も', '疑问词＋も＋否定，全面否定', 'だれもいません。何もありません。', 1, 4, 'grammar'),
  row('ね', '句末确认，对吧、是吧', 'あそこに犬がいますね。', 1, 4, 'reading'),
  row('も', '也', 'ご家族も横浜ですか。', 1, 4, 'reading'),
  row('に', '具体时间点', '森さんは7時に起きます。', 2, 5, 'grammar'),
  row('から', '时间起点', '9時から働きます。6時からです。', 2, 5, 'grammar'),
  row('まで', '时间终点', '2時まで勉強します。', 2, 5, 'grammar'),
  row('から～まで', '从某时到某时', '9時から6時まで働きました。', 2, 5, 'grammar'),
  row('は', '对比，把眼前这个和别的分开', '土曜日は働きません。魚は食べますが、肉は食べません。', 2, 5, 'grammar'),
  row('は', '接在に、から、まで后面表示对比', '7時には起きます。9時からは働きます。', 2, 5, 'grammar'),
  row('へ', '移动方向，作助词读え', '吉田さんは来月中国へ行きます。', 2, 6, 'grammar'),
  row('と', '一起行动的人，和……一起', '小野さんは友達と帰りました。', 2, 6, 'grammar'),
  row('で', '交通工具', '森さんは新幹線で行きます。自転車で行きます。', 2, 6, 'grammar'),
  row('から', '出发地点', '李さんは先月北京から来ました。', 2, 6, 'grammar'),
  row('まで', '到达的终点', '駅からアパートまで歩いて帰りました。', 2, 6, 'grammar'),
  row('に', '询问去了哪里，和へ接近，“に”指向点（到达、存在），“へ”	指向方向（朝那边去），', 'どこに行きましたか。', 2, 6, 'grammar'),
  row('を', '动作的对象，读お', '李さんは毎日コーヒーを飲みます。', 2, 7, 'reading'),
  row('で', '动作进行的场所，在……场所', '李さんは図書館で勉強します。', 2, 7, 'reading'),
  row('か', '或者，二者选一', 'パンかお粥を食べます。', 2, 7, 'reading'),
  row('を', '请给我……的对象', 'コーラとケーキをください。', 2, 7, 'reading'),
  row('も', '疑问词＋も＋否定', '何も食べませんでした。', 2, 7, 'reading'),
  row('で', '手段、材料、语言', '李さんは日本語で手紙を書きます。航空便で送りました。', 2, 8, 'reading'),
  row('に', '给予的对象', 'わたしは小野さんにお土産をあげます。', 2, 8, 'reading'),
  row('に', '得到的来源', 'わたしは小野さんに辞書をもらいました。', 2, 8, 'reading'),
  row('に', '会见、联系的对象', '李さんは明日長島さんに会います。', 2, 8, 'reading'),
  row('よ', '告知、提醒对方他还不知道的事，读升调', 'もう帰りましたよ。', 2, 8, 'reading'),
  row('も～も', '……也……也……，……和……都……', 'ファックスもメールも届きましたよ。', 2, 8, 'reading'),
]

/** 助词在名单里的位置。名单外的助词排在最后。 */
export function particleRank(particle: string): number {
  const index = (particleOrder as readonly string[]).indexOf(particle)
  return index === -1 ? particleOrder.length : index
}

/** 先按助词，再按课次。 */
export function sortedParticleUsages(rows: readonly ParticleUsage[] = particleUsages): ParticleUsage[] {
  return [...rows].sort((left, right) => {
    const rank = particleRank(left.particle) - particleRank(right.particle)
    if (rank !== 0) return rank
    if (left.particle !== right.particle) return left.particle.localeCompare(right.particle, 'ja')
    if (left.bookId !== right.bookId) return left.bookId.localeCompare(right.bookId)
    if (left.unit !== right.unit) return left.unit - right.unit
    return left.lesson - right.lesson
  })
}

/** 手机卡片按助词分组。 */
export function particleGroups(rows: readonly ParticleUsage[] = particleUsages): { particle: string; rows: ParticleUsage[] }[] {
  const groups: { particle: string; rows: ParticleUsage[] }[] = []
  for (const item of sortedParticleUsages(rows)) {
    const last = groups[groups.length - 1]
    if (last && last.particle === item.particle) last.rows.push(item)
    else groups.push({ particle: item.particle, rows: [item] })
  }
  return groups
}

/** 这一条助词对应的课文或语法页。 */
export function particleLessonPath(item: ParticleUsage): string {
  return `/study/${item.bookId}/${item.unit}/${item.lesson}/${item.section}`
}

/** 课程地址上显示的课文位置。 */
export function particleLessonLabel(item: ParticleUsage): string {
  const section = item.section === 'grammar' ? '语法' : '课文'
  return `${item.bookName} 第${item.lesson}课 · ${section}`
}
