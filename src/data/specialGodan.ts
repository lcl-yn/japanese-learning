/** 一条看似二类、实际按一类变的动词。三行对齐单词本：辞书形、连用形、ます形（动1）。 */
export interface SpecialGodan {
  write: string
  kana: string
  renyou: string
  renyouKana: string
  masu: string
  masuKana: string
  cn: string
  /** 同音或字形近、但是二类的词。没有则省略。 */
  unlike?: string
}

/** 常用的一批。课本和日常最容易跟二类搞混。 */
export const specialGodanCore: SpecialGodan[] = [
  row('帰る', 'かえる', '回去', '変える、替える是二类'),
  row('入る', 'はいる', '进入', '入れる是二类'),
  row('走る', 'はしる', '跑'),
  row('知る', 'しる', '知道'),
  row('切る', 'きる', '切', '着る是二类'),
  row('要る', 'いる', '需要', '居る是二类'),
  row('減る', 'へる', '减少', '経る是二类'),
  row('焦る', 'あせる', '着急'),
  row('限る', 'かぎる', '限于'),
  row('蹴る', 'ける', '踢'),
  row('滑る', 'すべる', '滑'),
  row('喋る', 'しゃべる', '聊天'),
  row('握る', 'にぎる', '握住'),
  row('参る', 'まいる', '去（自谦）；吃不消'),
  row('気に入る', 'きにいる', '中意', '不要说成気に入れます'),
]

/** 其余同样是一类。复合词看最后一个动词，横切る按切る，这里把本身常被当成一个词的也列上。 */
export const specialGodanRest: SpecialGodan[] = [
  row('嘲る', 'あざける', '嘲笑'),
  row('弄る', 'いじる', '摆弄'),
  row('炒る', 'いる', '炒', '和要る同音；居る是二类'),
  row('裏切る', 'うらぎる', '背叛'),
  row('抉る', 'えぐる', '挖'),
  row('返る', 'かえる', '返回、退回', '変える是二类'),
  row('齧る', 'かじる', '啃'),
  row('軋る', 'きしる', '嘎吱响'),
  row('斬る', 'きる', '砍', '着る是二类'),
  row('区切る', 'くぎる', '划分开'),
  row('湿気る', 'しける', '受潮'),
  row('しくじる', 'しくじる', '搞砸'),
  row('茂る', 'しげる', '茂盛'),
  row('湿る', 'しめる', '变潮湿', '閉める、締める是二类'),
  row('せびる', 'せびる', '纠缠着要'),
  row('競る', 'せる', '竞价'),
  row('千切る', 'ちぎる', '撕碎'),
  row('散る', 'ちる', '凋落、散开'),
  row('照る', 'てる', '照耀'),
  row('詰る', 'なじる', '责备'),
  row('捩る', 'ねじる', '拧'),
  row('罵る', 'ののしる', '骂'),
  row('捻る', 'ひねる', '扭、捻'),
  row('翻る', 'ひるがえる', '飘起、翻转'),
  row('耽る', 'ふける', '沉溺', '老ける是二类'),
  row('火照る', 'ほてる', '发热、发烫'),
  row('混じる', 'まじる', '混进去'),
  row('交じる', 'まじる', '夹在里面'),
  row('横切る', 'よこぎる', '横穿'),
  row('蘇る', 'よみがえる', '复苏'),
]

/**
 * 由辞书形生成连用形和ます形。一类る动词只把词尾る改成り。
 *
 * @param write 辞书形书写
 * @param kana 辞书形假名
 * @param cn 中文
 * @param unlike 容易认成二类的对照，可省略
 * @return 一条复习用的三类形态
 */
function row(write: string, kana: string, cn: string, unlike?: string): SpecialGodan {
  const renyouKana = `${kana.slice(0, -1)}り`
  const renyou = `${write.slice(0, -1)}り`
  return {
    write,
    kana,
    renyou,
    renyouKana,
    masu: `${renyou}ます`,
    masuKana: `${renyouKana}ます`,
    cn,
    unlike,
  }
}
