/** 一条动词的辞书形、连用形和ます形，对齐单词本的三行。 */
export interface VerbEntry {
  write: string
  kana: string
  renyou: string
  renyouKana: string
  masu: string
  masuKana: string
  cn: string
  /** 这一页上的动1、动2、动3。缺省时用整页的标记。 */
  tag?: '动1' | '动2' | '动3'
  /** 容易跟别的类搞混时的对照。没有则省略。 */
  note?: string
}

/** 同一类动词里的一组，标题写在表的上面。 */
export interface VerbGroup {
  title: string
  verbs: VerbEntry[]
}

/** 五十音图里的一整页动词。 */
export interface VerbSheet {
  title: string
  lead: string
  classTag: '动1' | '动2' | '动3'
  groups: VerbGroup[]
}

const I_ROW = new Set(['い', 'き', 'ぎ', 'し', 'じ', 'ち', 'ぢ', 'に', 'ひ', 'び', 'ぴ', 'み', 'り'])
const E_ROW = new Set(['え', 'け', 'げ', 'せ', 'ぜ', 'て', 'で', 'ね', 'へ', 'べ', 'ぺ', 'め', 'れ'])

const TO_I: Record<string, string> = {
  う: 'い',
  く: 'き',
  ぐ: 'ぎ',
  す: 'し',
  つ: 'ち',
  ぬ: 'に',
  ぶ: 'び',
  む: 'み',
  る: 'り',
}

const seen = new Set<string>()

/**
 * 辞书形假名是否呈「い段或え段 + る」，看着像二类。
 *
 * @param kana 辞书形假名
 * @return 像二类时为 true
 */
export function looksLikeIchidan(kana: string): boolean {
  if (!kana.endsWith('る') || kana.length < 2) return false
  const before = kana.slice(-2, -1)
  return I_ROW.has(before) || E_ROW.has(before)
}

/**
 * 记下书写，同一页数据里不让同一个辞书形出现两次。
 *
 * @param entry 已经生成好的一条
 * @return 原样返回，便于直接放进数组
 */
function take(entry: VerbEntry): VerbEntry {
  if (seen.has(entry.write)) throw new Error(`动词重复：${entry.write}`)
  seen.add(entry.write)
  return entry
}

/**
 * 一类动词：词尾从う段换成い段，再加ます。
 *
 * @param write 辞书形书写
 * @param kana 辞书形假名
 * @param cn 中文
 * @param note 对照说明，可省略
 * @return 一条一类动词
 */
function godan(write: string, kana: string, cn: string, note?: string): VerbEntry {
  const tail = kana.slice(-1)
  const next = TO_I[tail]
  if (!next || write.slice(-1) !== tail) throw new Error(`不是一类词尾：${write}`)
  const renyou = `${write.slice(0, -1)}${next}`
  const renyouKana = `${kana.slice(0, -1)}${next}`
  return take({
    write,
    kana,
    renyou,
    renyouKana,
    masu: `${renyou}ます`,
    masuKana: `${renyouKana}ます`,
    cn,
    note,
  })
}

/**
 * 二类动词：去掉词尾る，再加ます。
 *
 * @param write 辞书形书写
 * @param kana 辞书形假名
 * @param cn 中文
 * @param note 对照说明，可省略
 * @return 一条二类动词
 */
function ichidan(write: string, kana: string, cn: string, note?: string): VerbEntry {
  if (!write.endsWith('る') || !looksLikeIchidan(kana)) throw new Error(`不是二类：${write}`)
  const renyou = write.slice(0, -1)
  const renyouKana = kana.slice(0, -1)
  return take({
    write,
    kana,
    renyou,
    renyouKana,
    masu: `${renyou}ます`,
    masuKana: `${renyouKana}ます`,
    cn,
    note,
  })
}

/**
 * 三类里跟着「する」变的词。连用形把する换成し。
 *
 * @param write 辞书形书写，以する结尾
 * @param kana 辞书形假名，以する结尾
 * @param cn 中文
 * @return 一条三类动词
 */
function suru(write: string, kana: string, cn: string): VerbEntry {
  if (!write.endsWith('する') || !kana.endsWith('する')) throw new Error(`不是する动词：${write}`)
  const renyou = `${write.slice(0, -2)}し`
  const renyouKana = `${kana.slice(0, -2)}し`
  return take({
    write,
    kana,
    renyou,
    renyouKana,
    masu: `${renyou}ます`,
    masuKana: `${renyouKana}ます`,
    cn,
  })
}

/** 来る单独变：连用形是来（き），ます形是来ます。 */
function kuru(): VerbEntry {
  return take({
    write: '来る',
    kana: 'くる',
    renyou: '来',
    renyouKana: 'き',
    masu: '来ます',
    masuKana: 'きます',
    cn: '来',
  })
}

const kuruVerb = kuru()
const suruVerb = suru('する', 'する', '做')

/** ～する動詞。学到新的名词加する，追加到末尾。 */
const suruCompounds: VerbEntry[] = [
      suru('勉強する', 'べんきょうする', '学习'),
      suru('練習する', 'れんしゅうする', '练习'),
      suru('コピーする', 'コピーする', '复印'),
      suru('掃除する', 'そうじする', '打扫'),
      suru('洗濯する', 'せんたくする', '洗衣服'),
      suru('料理する', 'りょうりする', '做菜'),
      suru('買い物する', 'かいものする', '买东西'),
      suru('散歩する', 'さんぽする', '散步'),
      suru('運動する', 'うんどうする', '运动'),
      suru('旅行する', 'りょこうする', '旅行'),
      suru('運転する', 'うんてんする', '开车'),
      suru('電話する', 'でんわする', '打电话'),
      suru('説明する', 'せつめいする', '说明'),
      suru('案内する', 'あんないする', '带路、介绍情况'),
      suru('紹介する', 'しょうかいする', '介绍'),
      suru('準備する', 'じゅんびする', '准备'),
      suru('参加する', 'さんかする', '参加'),
      suru('出席する', 'しゅっせきする', '出席'),
      suru('質問する', 'しつもんする', '提问'),
      suru('返事する', 'へんじする', '回复'),
      suru('予約する', 'よやくする', '预约'),
      suru('注文する', 'ちゅうもんする', '点餐、订购'),
      suru('約束する', 'やくそくする', '约定'),
      suru('心配する', 'しんぱいする', '担心'),
      suru('結婚する', 'けっこんする', '结婚'),
      suru('卒業する', 'そつぎょうする', '毕业'),
      suru('留学する', 'りゅうがくする', '留学'),
      suru('出張する', 'しゅっちょうする', '出差'),
      suru('残業する', 'ざんぎょうする', '加班'),
      suru('確認する', 'かくにんする', '确认'),
      suru('連絡する', 'れんらくする', '联系'),
      suru('相談する', 'そうだんする', '商量'),
      suru('注意する', 'ちゅういする', '注意'),
      suru('経験する', 'けいけんする', '经历'),
      suru('完了する', 'かんりょうする', '完成'),
]

/** 二类。え段る、い段る分开，新词追加到对应的一组。 */
const class2Groups: VerbGroup[] = [
  {
    title: 'る前面是え段',
    verbs: [
      ichidan('食べる', 'たべる', '吃'),
      ichidan('教える', 'おしえる', '教、告诉'),
      ichidan('覚える', 'おぼえる', '记住'),
      ichidan('忘れる', 'わすれる', '忘记'),
      ichidan('開ける', 'あける', '打开'),
      ichidan('閉める', 'しめる', '关上'),
      ichidan('始める', 'はじめる', '开始'),
      ichidan('考える', 'かんがえる', '思考'),
      ichidan('答える', 'こたえる', '回答'),
      ichidan('変える', 'かえる', '改变', '帰る是一类'),
      ichidan('入れる', 'いれる', '放入', '入る是一类'),
      ichidan('付ける', 'つける', '安上、打开'),
      ichidan('掛ける', 'かける', '打（电话）、戴上'),
      ichidan('止める', 'やめる', '作罢'),
      ichidan('辞める', 'やめる', '辞职'),
      ichidan('決める', 'きめる', '决定'),
      ichidan('集める', 'あつめる', '收集'),
      ichidan('比べる', 'くらべる', '比较'),
      ichidan('調べる', 'しらべる', '调查'),
      ichidan('見せる', 'みせる', '给看'),
      ichidan('上げる', 'あげる', '给、举起'),
      ichidan('助ける', 'たすける', '帮忙'),
      ichidan('捨てる', 'すてる', '扔掉'),
      ichidan('受ける', 'うける', '接受、参加考试'),
      ichidan('迎える', 'むかえる', '迎接'),
      ichidan('遅れる', 'おくれる', '迟到、耽误'),
      ichidan('逃げる', 'にげる', '逃跑'),
      ichidan('続ける', 'つづける', '继续'),
      ichidan('見つける', 'みつける', '找到'),
      ichidan('疲れる', 'つかれる', '累'),
      ichidan('壊れる', 'こわれる', '坏掉'),
      ichidan('増える', 'ふえる', '增加'),
      ichidan('見える', 'みえる', '看得见'),
      ichidan('聞こえる', 'きこえる', '听得见'),
      ichidan('寝る', 'ねる', '睡觉'),
      ichidan('出る', 'でる', '出去'),
      ichidan('出かける', 'でかける', '出门'),
      ichidan('できる', 'できる', '会、能、完成'),
      ichidan('くれる', 'くれる', '给（我）'),
      ichidan('痩せる', 'やせる', '瘦'),
      ichidan('届ける', 'とどける', '投递、提交'),
      ichidan('炒める', 'いためる', '炒'),
      ichidan('揚げる', 'あげる', '炸'),
      ichidan('ゆでる', 'ゆでる', '煮、烫、焯'),
    ],
  },
  {
    title: 'る前面是い段',
    verbs: [
      ichidan('見る', 'みる', '看'),
      ichidan('起きる', 'おきる', '起床'),
      ichidan('着る', 'きる', '穿', '切る是一类'),
      ichidan('居る', 'いる', '在', '要る是一类'),
      ichidan('降りる', 'おりる', '下来、下车'),
      ichidan('浴びる', 'あびる', '淋、照'),
      ichidan('借りる', 'かりる', '借入'),
      ichidan('足りる', 'たりる', '足够'),
      ichidan('信じる', 'しんじる', '相信'),
      ichidan('感じる', 'かんじる', '感觉'),
      ichidan('落ちる', 'おちる', '掉下'),
      ichidan('伸びる', 'のびる', '伸长、增长'),
      ichidan('過ぎる', 'すぎる', '经过、过度'),
      ichidan('生きる', 'いきる', '活'),
      ichidan('煮る', 'にる', '煮、炖、熬'),
    ],
  },
]

/** 一类。按词尾的行分开，新词追加到同一行的末尾。 */
const class1Groups: VerbGroup[] = [
  {
    title: '「う」结尾',
    verbs: [
      godan('会う', 'あう', '见面'),
      godan('買う', 'かう', '买'),
      godan('使う', 'つかう', '使用'),
      godan('歌う', 'うたう', '唱歌'),
      godan('洗う', 'あらう', '洗'),
      godan('言う', 'いう', '说', '言います读いいます'),
      godan('思う', 'おもう', '想、认为'),
      godan('習う', 'ならう', '学习'),
      godan('払う', 'はらう', '支付'),
      godan('もらう', 'もらう', '收到'),
      godan('違う', 'ちがう', '不同'),
    ],
  },
  {
    title: '「く」结尾',
    verbs: [
      godan('書く', 'かく', '写'),
      godan('聞く', 'きく', '听、问'),
      godan('歩く', 'あるく', '走、步行'),
      godan('働く', 'はたらく', '工作'),
      godan('着く', 'つく', '到达'),
      godan('置く', 'おく', '放'),
      godan('開く', 'ひらく', '开', '他动词打开是二类開ける'),
      godan('泣く', 'なく', '哭'),
      godan('引く', 'ひく', '拉、查'),
      godan('行く', 'いく', '去', 'ます形读いきます'),
      godan('焼く', 'やく', '烧烤'),
    ],
  },
  {
    title: '「ぐ」结尾',
    verbs: [
      godan('泳ぐ', 'およぐ', '游泳'),
      godan('急ぐ', 'いそぐ', '着急赶路'),
      godan('脱ぐ', 'ぬぐ', '脱'),
    ],
  },
  {
    title: '「す」结尾',
    verbs: [
      godan('話す', 'はなす', '说、谈话'),
      godan('出す', 'だす', '拿出、提交'),
      godan('押す', 'おす', '按、推'),
      godan('返す', 'かえす', '归还'),
      godan('貸す', 'かす', '借出'),
      godan('消す', 'けす', '关掉、擦掉'),
      godan('直す', 'なおす', '修理、改正'),
      godan('起こす', 'おこす', '叫醒'),
      godan('探す', 'さがす', '找'),
      godan('渡す', 'わたす', '递给'),
      godan('暮らす', 'くらす', '生活'),
      godan('蒸す', 'むす', '蒸'),
    ],
  },
  {
    title: '「つ」结尾',
    verbs: [
      godan('待つ', 'まつ', '等'),
      godan('立つ', 'たつ', '站'),
      godan('持つ', 'もつ', '拿着、持有'),
      godan('打つ', 'うつ', '打'),
      godan('勝つ', 'かつ', '赢'),
    ],
  },
  {
    title: '「ぬ」结尾',
    verbs: [godan('死ぬ', 'しぬ', '死')],
  },
  {
    title: '「ぶ」结尾',
    verbs: [
      godan('遊ぶ', 'あそぶ', '玩'),
      godan('飛ぶ', 'とぶ', '飞'),
      godan('呼ぶ', 'よぶ', '叫、招呼'),
      godan('選ぶ', 'えらぶ', '选择'),
      godan('運ぶ', 'はこぶ', '搬运'),
      godan('並ぶ', 'ならぶ', '排队'),
      godan('喜ぶ', 'よろこぶ', '高兴'),
      godan('学ぶ', 'まなぶ', '学习'),
    ],
  },
  {
    title: '「む」结尾',
    verbs: [
      godan('読む', 'よむ', '读'),
      godan('飲む', 'のむ', '喝'),
      godan('住む', 'すむ', '住'),
      godan('休む', 'やすむ', '休息'),
      godan('頼む', 'たのむ', '拜托、点餐'),
      godan('楽しむ', 'たのしむ', '享受'),
    ],
  },
  {
    title: '「る」结尾',
    verbs: [
      godan('作る', 'つくる', '做、制作'),
      godan('取る', 'とる', '取、上（课）'),
      godan('撮る', 'とる', '拍照'),
      godan('乗る', 'のる', '乘坐'),
      godan('座る', 'すわる', '坐'),
      godan('送る', 'おくる', '送、寄'),
      godan('分かる', 'わかる', '明白'),
      godan('終わる', 'おわる', '结束'),
      godan('始まる', 'はじまる', '开始'),
      godan('売る', 'うる', '卖'),
      godan('降る', 'ふる', '下（雨、雪）'),
      godan('成る', 'なる', '成为'),
      godan('やる', 'やる', '做'),
      godan('困る', 'こまる', '为难'),
      godan('変わる', 'かわる', '变化'),
      godan('止まる', 'とまる', '停下'),
      godan('残る', 'のこる', '剩下'),
      godan('戻る', 'もどる', '返回'),
      godan('頑張る', 'がんばる', '努力、加油'),
      godan('帰る', 'かえる', '回去', '変える是二类'),
      godan('入る', 'はいる', '进入', '入れる是二类'),
      godan('走る', 'はしる', '跑', '看着像二类'),
      godan('切る', 'きる', '切', '着る是二类'),
      godan('知る', 'しる', '知道', '看着像二类'),
      godan('要る', 'いる', '需要', '居る是二类'),
    ],
  },
]

/**
 * 一类里的行く，借到三类页和来る对照。
 * 它仍是一类，标记保持动1。
 *
 * @return 带对照说明的行く
 */
function ikuBesideKuru(): VerbEntry {
  const verb = class1Groups.flatMap((group) => group.verbs).find((item) => item.write === '行く')
  if (!verb) throw new Error('一类里没有行く')
  return { ...verb, tag: '动1', note: '一类，不是カ変。ます形读いきます' }
}

/** 三类、二类、一类三页。地址 topic 用 verb3、verb2、verb1。 */
export const verbClassSheets = {
  verb3: {
    title: '三类动词',
    lead: '三类只有カ変和サ変。カ変是「来る」：连用形来（き），ます形来ます。サ変是「する」：连用形し。名词加する整词跟着する变，收在～する動詞，也叫複合サ変動詞。去「行く」是一类，ます形读いきます，列在カ変下面和来对照。',
    classTag: '动3',
    groups: [
      { title: 'カ変', verbs: [kuruVerb, ikuBesideKuru()] },
      { title: 'サ変', verbs: [suruVerb] },
      { title: '～する動詞', verbs: suruCompounds },
    ],
  },
  verb2: {
    title: '二类动词',
    lead: '辞书形以る结尾，而且る前面是い段或え段。去掉る就是连用形，再加ます，如食べる→食べます。先确认不在「特殊一类动词」里。',
    classTag: '动2',
    groups: class2Groups,
  },
  verb1: {
    title: '一类动词',
    lead: '词尾在う段。ます形把这个词尾换成同一行的い段，再加ます，如読む→読みます。下面按词尾分开。以「いる」「える」结尾却列在这里的，看着像二类，实际把る改成り，也收在「特殊一类动词」。',
    classTag: '动1',
    groups: class1Groups,
  },
} as const satisfies Record<'verb3' | 'verb2' | 'verb1', VerbSheet>
