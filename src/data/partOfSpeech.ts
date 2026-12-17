import type { Word } from '@/types/word'

/** 一条例句。纯假名时 kana 留空，页面不再重复读音。 */
export interface PosExample {
  write: string
  kana: string
  cn: string
}

/** 单词本方括号里的一种写法。 */
export interface PosEntry {
  tag: string
  name: string
  explain: string
  usage: string
  examples: PosExample[]
}

/** 「词性解释」里的一组。 */
export interface PosGroup {
  id: string
  title: string
  items: PosEntry[]
}

/** 五十音图「词性解释」：按单词本里出现的标记说明。 */
export const posGroups: PosGroup[] = [
  {
    id: 'noun',
    title: '指人或事物',
    items: [
      {
        tag: '名',
        name: '名词',
        explain: '表示人、事物、地点或抽象概念。单词本把名词写成「名」。',
        usage: '做主语时常接「は」「が」，做宾语时常接「を」。修饰另一个名词时，中间加「の」。',
        examples: [
          { write: '学生', kana: 'がくせい', cn: '学生' },
          { write: '本', kana: 'ほん', cn: '书' },
          { write: '学生の本', kana: 'がくせいのほん', cn: '学生的书' },
        ],
      },
      {
        tag: '专',
        name: '专有名词',
        explain: '某一个人、地方或机构的名字，不是一类事物的通称。',
        usage: '一般直接使用，前面不再加「この」去泛指。地名、人名、国名都归在这里。',
        examples: [
          { write: '東京', kana: 'とうきょう', cn: '东京' },
          { write: '佐藤', kana: 'さとう', cn: '佐藤' },
          { write: '中国', kana: 'ちゅうごく', cn: '中国' },
        ],
      },
      {
        tag: '代词',
        name: '代词',
        explain: '用来代替已经知道的人或事物，避免把名词再说一遍。',
        usage: '「これ／それ／あれ」单独指东西。「この／その／あの」必须再接名词，那是连体词，不是代词。',
        examples: [
          { write: '私', kana: 'わたし', cn: '我' },
          { write: 'これ', kana: '', cn: '这个' },
          { write: '彼', kana: 'かれ', cn: '他' },
        ],
      },
    ],
  },
  {
    id: 'verb',
    title: '动词和它的标记',
    items: [
      {
        tag: '动词',
        name: '动词',
        explain: '表示动作、作用或变化，词尾会变。单词本的中文释义旁标「动词」。',
        usage: '对别人说话，句末多用ます形。否定、过去都从辞书形出发去变。分得清类别时，改看下面的动1、动2、动3。',
        examples: [
          { write: '行きます', kana: 'いきます', cn: '去' },
          { write: '食べます', kana: 'たべます', cn: '吃' },
        ],
      },
      {
        tag: '辞书形',
        name: '辞书形',
        explain: '词典上的原形，也是给动词分类的依据。日文书写和假名上，动词主词这一行标辞书形。',
        usage: '查词典、接「な」表示禁止、接「ことができる」时用这一形。礼貌说法不要停在辞书形，要改成ます形。',
        examples: [
          { write: '行く', kana: 'いく', cn: '去' },
          { write: '食べる', kana: 'たべる', cn: '吃' },
          { write: '来る', kana: 'くる', cn: '来' },
        ],
      },
      {
        tag: '连用形',
        name: '连用形',
        explain: 'ます形去掉「ます」之后剩下的部分。一类把词尾换成い段，二类去掉「る」，三类是「し」和「来」。',
        usage: '后面接ます、たい、ながら。也可以用来把前后两件事连在一句里。',
        examples: [
          { write: '行き', kana: 'いき', cn: '去（ます形的词干）' },
          { write: '食べ', kana: 'たべ', cn: '吃（ます形的词干）' },
          { write: '来', kana: 'き', cn: '来（ます形的词干）' },
        ],
      },
      {
        tag: '动1',
        name: '一类动词',
        explain: '辞书形的词尾在う段，也叫五段动词。词尾会在あいうえお五行之间变化。',
        usage: 'ます形：词尾换成同一行的い段，再加ます。帰る、入る、走る虽然看起来像二类，ます形仍是帰ります、入ります、走ります。例外在「特殊一类动词」，常用的一类在「一类动词」。',
        examples: [
          { write: '行く → 行きます', kana: 'いく → いきます', cn: '去' },
          { write: '読む → 読みます', kana: 'よむ → よみます', cn: '读' },
          { write: '帰る → 帰ります', kana: 'かえる → かえります', cn: '回去' },
        ],
      },
      {
        tag: '动2',
        name: '二类动词',
        explain: '辞书形以「る」结尾，而且「る」前面的假名在い段或え段。也叫一段动词。',
        usage: '去掉「る」，再加ます。先看是不是「特殊一类动词」，再归到这里。常用的二类在「二类动词」。',
        examples: [
          { write: '食べる → 食べます', kana: 'たべる → たべます', cn: '吃' },
          { write: '見る → 見ます', kana: 'みる → みます', cn: '看' },
          { write: '起きる → 起きます', kana: 'おきる → おきます', cn: '起床' },
        ],
      },
      {
        tag: '动3',
        name: '三类动词',
        explain: '只有「来る」和「する」，也叫カ変、サ変。变形不按一类、二类的规则走。',
        usage: 'カ変「来る」变成来ます。サ変「する」变成します，名词加する的整词跟着变。去「行く」是一类，ます形是いきます。常用的在「三类动词」。',
        examples: [
          { write: 'する → します', kana: '', cn: '做' },
          { write: '来る → 来ます', kana: 'くる → きます', cn: '来' },
          { write: '勉強する → 勉強します', kana: 'べんきょうする → べんきょうします', cn: '学习' },
        ],
      },
    ],
  },
  {
    id: 'adjective',
    title: '形容词',
    items: [
      {
        tag: '形容词',
        name: 'い形容词',
        explain: '词尾是「い」，能直接修饰名词，也能在句末作谓语，而且会变形。',
        usage: '修饰名词时直接放在前面，不加「な」。否定把「い」换成「くない」，过去换成「かった」。',
        examples: [
          { write: '高い', kana: 'たかい', cn: '高、贵' },
          { write: '高い本', kana: 'たかいほん', cn: '贵的书' },
          { write: '高くない', kana: 'たかくない', cn: '不高、不贵' },
        ],
      },
      {
        tag: '形容动词',
        name: 'な形容词',
        explain: '词干不以「い」结尾。修饰名词时要加「な」，句末用「だ」或「です」。',
        usage: '否定用「ではない」。不要和词尾是「い」的形容词用同一套变形。',
        examples: [
          { write: '静か', kana: 'しずか', cn: '安静' },
          { write: '静かな部屋', kana: 'しずかなへや', cn: '安静的房间' },
          { write: '静かです', kana: 'しずかです', cn: '很安静' },
        ],
      },
    ],
  },
  {
    id: 'modify',
    title: '修饰和连接',
    items: [
      {
        tag: '副词',
        name: '副词',
        explain: '修饰动词、形容词或其他副词，说明方式、程度或时间。本身不变形。',
        usage: '大多放在被修饰的词前面。',
        examples: [
          { write: 'ゆっくり', kana: '', cn: '慢慢地' },
          { write: 'とても', kana: '', cn: '很' },
          { write: 'もう', kana: '', cn: '已经' },
        ],
      },
      {
        tag: '连体词',
        name: '连体词',
        explain: '只能放在名词前面修饰名词，不变形，后面也不能再加「な」或「の」。',
        usage: '直接接名词。指示事物的样子时，用「この本」，不要说「これ本」。',
        examples: [
          { write: 'この本', kana: 'このほん', cn: '这本书' },
          { write: '大きな木', kana: 'おおきなき', cn: '大树' },
          { write: 'どんな人', kana: '', cn: '什么样的人' },
        ],
      },
      {
        tag: '接续词',
        name: '接续词',
        explain: '连接前后两句，表示顺接、转折或原因。',
        usage: '放在后一句的开头，本身不修饰名词或动词。',
        examples: [
          { write: 'そして', kana: '', cn: '而且、然后' },
          { write: 'しかし', kana: '', cn: '但是' },
          { write: 'だから', kana: '', cn: '所以' },
        ],
      },
      {
        tag: '接头词',
        name: '接头词',
        explain: '接在别的词前面，给它加上礼貌、尊敬或程度。不能单独成句。',
        usage: '「お」「ご」多用于礼貌说法，「真」用来加强程度。',
        examples: [
          { write: 'お茶', kana: 'おちゃ', cn: '茶' },
          { write: 'ご飯', kana: 'ごはん', cn: '饭' },
          { write: '真新しい', kana: 'まあたらしい', cn: '崭新' },
        ],
      },
      {
        tag: '后缀',
        name: '后缀',
        explain: '接在别的词后面，表示称呼、复数，或把词变成名词。不能单独使用。',
        usage: '先有一个词，再把后缀接上去。称呼用人名加「さん」。',
        examples: [
          { write: '山田さん', kana: 'やまださん', cn: '山田（礼貌称呼）' },
          { write: '子供たち', kana: 'こどもたち', cn: '孩子们' },
          { write: '高さ', kana: 'たかさ', cn: '高度' },
        ],
      },
    ],
  },
  {
    id: 'set',
    title: '整句来记',
    items: [
      {
        tag: '词组',
        name: '词组',
        explain: '两个以上的词固定在一起用。单词本把整条当成一个条目。',
        usage: '按整句来记，不必再拆开改变词尾。',
        examples: [
          { write: 'お願いします', kana: 'おねがいします', cn: '拜托了' },
          { write: 'ただいま', kana: '', cn: '我回来了' },
        ],
      },
      {
        tag: '寒暄语',
        name: '寒暄语',
        explain: '见面、分别、感谢时的固定说法。单词本里专门打招呼的，有时写成「问候语」，看法相同。',
        usage: '整句说出，一般不改词尾，也不再拆开分析。',
        examples: [
          { write: 'おはようございます', kana: '', cn: '早上好' },
          { write: 'こんにちは', kana: '', cn: '你好' },
          { write: 'ありがとうございます', kana: '', cn: '谢谢' },
        ],
      },
      {
        tag: '感叹词',
        name: '感叹词',
        explain: '表达惊讶、应答或呼唤，常常自己就是一句。既能感叹又能修饰动词时，单词本写成「感叹词,副词」。',
        usage: '放在句首，或单独说。它不修饰后面的名词。',
        examples: [
          { write: 'ああ', kana: '', cn: '啊' },
          { write: 'はい', kana: '', cn: '是、好的' },
          { write: 'ええ', kana: '', cn: '嗯' },
        ],
      },
      {
        tag: '疑问词',
        name: '疑问词',
        explain: '用来提问，问人、事物、地点或时间。',
        usage: '句末加「か」构成问句。疑问词做主语时用「が」，不用「は」。「何」单独说时读なに，后面接量词时常读なん。',
        examples: [
          { write: 'だれ', kana: '', cn: '谁' },
          { write: '何', kana: 'なに／なん', cn: '什么' },
          { write: 'どこ', kana: '', cn: '哪里' },
        ],
      },
    ],
  },
]

/** 词性标记里的分隔符：词条上会写成「感叹词,副词」这样的组合。 */
const PART_SEPARATOR = /[,，]/

/** 词性解释里出现的标记，也是筛选下拉框里的顺序。 */
const POS_ORDER = posGroups.flatMap((group) => group.items).map((item) => item.tag)

/**
 * 把词性标记拆开，去掉空白。
 *
 * @param value 词条上的词性标记
 * @return 组合标记拆成的一项或多项
 */
export function splitPartOfSpeech(value: string): string[] {
  return value
    .split(PART_SEPARATOR)
    .map((tag) => tag.trim())
    .filter(Boolean)
}

/**
 * 一条词在主词、连用形和ます形上出现的全部词性。
 * 主词标着辞书形时，中文栏显示动词，按动词筛选也要能命中。
 *
 * @param word 词条
 * @return 三个位置上的词性标记；辞书形另附动词
 */
export function wordPartOfSpeech(word: Word): string[] {
  const tags = [
    ...splitPartOfSpeech(word.part_of_speech),
    ...splitPartOfSpeech(word.renyou_form?.part_of_speech ?? ''),
    ...splitPartOfSpeech(word.verb_form?.part_of_speech ?? ''),
  ]
  if (splitPartOfSpeech(word.part_of_speech).includes('辞书形') && !tags.includes('动词')) {
    tags.push('动词')
  }
  return tags
}

/**
 * 下拉框里的词性选项，先按词性解释的顺序，再补上词库里多出来的标记。
 *
 * @param words 词库里的全部词条
 * @return 去重后的词性标记
 */
export function partOfSpeechOptions(words: Word[]): string[] {
  const found = new Set(words.flatMap(wordPartOfSpeech))
  const extra = [...found]
    .filter((tag) => !POS_ORDER.includes(tag))
    .sort((a, b) => a.localeCompare(b, 'zh'))
  return [...POS_ORDER.filter((tag) => found.has(tag)), ...extra]
}
