// 地球Online - 全量游戏数据（v2 全机制版）
// 所有文案集中在此。改梗、加内容、加机制文案，只动这个文件。
// effects 通用字段（game.js 统一处理）：
//   money 金钱 / debt 负债 / house 1买房 / exp 经验 / age 直接改龄
//   attrs:{属性:±} / relations:{parents|friends|partner|child:±} 亲密度
//   partner:'marry'|'divorce' / child:'add' / skills:['id'] 学会技能
//   passive:{rent,dividend} 被动收入 / job:'职业名' 转职入职
//   result:'毒舌后果文案'
// req:{attrs:{智商:70}, skills:['id'], job:'程序员', rel:'partner'} 选项出现条件

const ATTRS = ['智商', '体力', '颜值', '情商', '财运', '运气'];

// ---------- 出生点 ----------
const CITIES = [
  { name: '卷都·一线城市', money: 20000, attr: { 智商: 5, 体力: -5 }, desc: '起跑线在别人终点线附近，但你的发际线已经撤退。' },
  { name: '魔都·超一线', money: 30000, attr: { 颜值: 5, 体力: -8 }, desc: '繁华得很，也贵得很，呼吸都要钱。' },
  { name: '湾区·新一线', money: 15000, attr: { 财运: 5 }, desc: '风口上的猪都能飞，你也许就是那头猪。' },
  { name: '躺平小城·十八线', money: 2000, attr: { 体力: 10 }, desc: '节奏慢得能听见自己掉头发。' },
  { name: '故乡县城', money: 5000, attr: { 情商: 5, 体力: 5 }, desc: '熟人社会，办事靠脸熟。' },
  { name: '海外服务器', money: 50000, attr: { 智商: 8, 情商: -5 }, desc: '你转服了，但也听不懂本地黑话。' },
  // --- 杭州本地梗 ---
  { name: '杭州·余杭码农谷', money: 18000, attr: { 智商: 6, 体力: -6 }, desc: '西溪的晚风里全是 996，房价和发量成反比。' },
  { name: '杭州·西湖相亲角', money: 8000, attr: { 颜值: 4, 情商: 4 }, desc: '断桥边不只有许仙，还有你妈替你挂的征婚牌。' },
  { name: '杭州·未来科技城', money: 16000, attr: { 智商: 5, 财运: 5 }, desc: '阿里网易拼多多，互联网的风口你都赶上了，除了钱包。' },
  { name: '杭州·武林商圈', money: 22000, attr: { 颜值: 6, 财运: 3 }, desc: '商场里的奶茶比你的人生规划还清晰。' },
  { name: '杭州·之江文艺区', money: 6000, attr: { 情商: 6, 颜值: 3 }, desc: '美院隔壁，空气里都是文艺和穷。' },
  { name: '杭州·滨江高新', money: 20000, attr: { 智商: 5, 体力: -5 }, desc: '物联网和直播基地，工资高但地铁 5 号线的痛你早晚懂。' },
];

const FAMILIES = [
  { name: '普通家庭', money: 5000, attr: {}, desc: '父母给你一身正气和一张身份证，装备全靠自己打。' },
  { name: '拆二代', money: 500000, attr: { 颜值: 3 }, desc: '你家的墙比别人的脸还值钱。' },
  { name: '寒门', money: 0, attr: { 体力: 5 }, desc: '穷且益坚，你比同龄人更能扛。' },
  { name: '体制内家庭', money: 20000, attr: { 情商: 5 }, desc: '你从小懂得什么叫"规矩"。' },
  { name: '暴发户', money: 100000, attr: { 颜值: 3 }, desc: '钱来得太快，品味还没跟上。' },
  { name: '单亲家庭', money: 3000, attr: { 情商: 4 }, desc: '你比同龄人更早懂大人世界的难。' },
  { name: '留守儿童家庭', money: 2000, attr: { 体力: 4, 情商: -3 }, desc: '你学会了和自己玩，也学会了想家。' },
  { name: '书香门第', money: 10000, attr: { 智商: 6, 情商: 3 }, desc: '家里书多，钱不多，但谈吐有底。' },
  { name: '生意人家庭', money: 60000, attr: { 财运: 5 }, desc: '你从小在计算器上长大，金钱观超前。' },
  { name: '丁克家族', money: 30000, attr: { 颜值: 4 }, desc: '家里没小孩吵，存款比你同龄人都厚。' },
];

// ---------- 天赋（含负面 debuff）----------
const TALENTS = [
  { name: '锦鲤体质', attr: { 运气: 15 }, desc: '欧皇附体，但你分不清这是运气还是巧合。' },
  { name: '卷王之王', attr: { 智商: 10, 体力: -5 }, desc: '你卷起来连自己都怕。' },
  { name: '盛世美颜', attr: { 颜值: 15 }, desc: '看脸的世界，你开了挂。' },
  { name: '社牛症', attr: { 情商: 15 }, desc: '在人群里你像回了家。' },
  { name: '财迷心窍', attr: { 财运: 15, 体力: -3 }, desc: '你能闻得到钱的味道。' },
  { name: '铁打的身体', attr: { 体力: 15 }, desc: '熬夜对你只是热身。' },
  { name: '天赋异禀', attr: { 智商: 15, 体力: -3 }, desc: '天生聪明，但也天生懒。' },
  { name: '非酋本酋', attr: { 运气: 20, 财运: 5, 颜值: -5 }, desc: '系统给你补偿了运气，又拿走了颜值，很公平。' },
  { name: '佛系青年', attr: { 情商: 5, 体力: 5 }, desc: '无所谓，都行，随便。' },
  { name: '啃老预备役', money: 80000, attr: { 情商: -5 }, desc: '你的初始装备叫"父母"。' },
  { name: '拖延晚期', attr: { 智商: 5, 体力: -5 }, desc: 'Deadline 是你第一生产力。' },
  { name: '玄学信徒', attr: { 运气: 8, 财运: 8, 智商: -3 }, desc: '转发锦鲤有用，真的（心理作用）。' },
  { name: '格局打开', attr: { 智商: 8, 情商: 8 }, desc: '你看得比别人远，也比别人穷得清醒。' },
  { name: '情绪稳定', attr: { 情商: 10, 体力: 3 }, desc: '天塌下来你先坐好，再想怎么塌。' },
  { name: '社交恐怖分子', attr: { 情商: 12, 颜值: -2 }, desc: '你不是社牛，你是把社恐逼到墙角的人。' },
  { name: '读书机器', attr: { 智商: 12, 体力: -4 }, desc: '图书馆是你的副本，眼镜是你的装备。' },
  { name: '嘴炮王者', attr: { 情商: 10, 智商: 5 }, desc: '吵架你没输过，恋爱你没赢过。' },
  { name: '选择困难症', debuff: true, attr: { 智商: -5, 情商: -5 }, desc: '点份外卖能纠结到店关门。' },
  { name: '社恐晚期', debuff: true, attr: { 情商: -10, 体力: -2 }, desc: '电话响你先死一次。' },
  { name: '容貌焦虑', debuff: true, attr: { 颜值: -8, 情商: -3 }, desc: '镜子是你最大的敌人。' },
  { name: '月光族宿命', debuff: true, attr: { 财运: -8 }, desc: '工资到账即视通，余额永远是两位数。' },
  { name: '健康暴雷', debuff: true, attr: { 体力: -12 }, desc: '你的身体是豆腐渣工程。' },
  { name: '恋爱脑', debuff: true, attr: { 情商: 8, 财运: -8 }, desc: '一谈恋爱智商清零，钱包清空。' },
  { name: '中二晚期', debuff: true, attr: { 颜值: -3, 运气: -3 }, desc: '你坚信自己是主角，直到账单来了。' },
  { name: '内耗体质', debuff: true, attr: { 情商: -6, 体力: -4 }, desc: '还没做事，已经累在了想这件事上。' },
  { name: '暴富命格', attr: { 财运: 12, 运气: 6 }, desc: '钱找你，比你找钱容易。' },
  { name: '长寿基因', attr: { 体力: 10, 运气: 3 }, desc: '你家的祖传秘方是：别折腾。' },
  { name: '人间清醒', attr: { 情商: 6, 智商: 6 }, desc: '你看透了游戏规则，然后继续玩。' },
  { name: '斜杠预备', attr: { 智商: 5, 财运: 5 }, desc: '你随时准备搞副业，也随时准备放弃。' },
  { name: '锦鲤克星', debuff: true, attr: { 运气: -10 }, desc: '锦鲤见你都绕道走。' },
];

// ---------- 装备抽卡池（gacha，花重生币十连）----------
const EQUIPMENTS = [
  { name: '大厂工牌', desc: '身份的象征，也是卖身的凭证。', attr: { 财运: 5 } },
  { name: '648 充值礼包', desc: '你以为充的是游戏，其实是人生。', attr: { 运气: 6 } },
  { name: '房产证', desc: '这辈子最重的装备，没有之一。', attr: { 财运: 6 } },
  { name: '防脱洗发水', desc: '智商税，但你不交就掉光。', attr: { 颜值: 4 } },
  { name: '健身年卡', desc: '买的时候很壮，用的时候很慌。', attr: { 体力: 5 } },
  { name: '副业秘籍', desc: '教你用时间换钱，再用钱买时间。', attr: { 财运: 4, 智商: 3 } },
  { name: '社交名片', desc: '递出去的是面子，收回来的是人脉。', attr: { 情商: 5 } },
  { name: '锦鲤挂件', desc: '心理安慰，但安慰也是力量。', attr: { 运气: 5 } },
  { name: '保温杯', desc: '中年人的图腾，泡枸杞也泡无奈。', attr: { 体力: 4 } },
  { name: '理财笔记', desc: '记着记着，你发现钱没记进来。', attr: { 财运: 5, 智商: 3 } },
  { name: '颜值滤镜', desc: '照相机里的你，才是真的你。', attr: { 颜值: 6 } },
  { name: '内推码', desc: '一条神秘代码，打开大厂门。', attr: { 智商: 3, 财运: 4 } },
  { name: '冥想 App 会员', desc: '花钱买平静，平静里还是焦虑。', attr: { 情商: 4, 体力: 3 } },
  { name: '源码全集', desc: '你没全看，但你拥有了它。', attr: { 智商: 5 } },
  { name: '欧皇勋章', desc: '非酋的噩梦，欧皇的勋章。', attr: { 运气: 8 } },
];

// ---------- 难度 ----------
const DIFFICULTIES = [
  { name: '新手村', money: 20000, attr: { 智商: 5, 体力: 5, 颜值: 5, 情商: 5, 财运: 5, 运气: 5 }, desc: '系统于心不忍，给你开了点挂。' },
  { name: '普通难度', money: 0, attr: {}, desc: '标准人间难度，祝好运。' },
  { name: '硬核人间', money: -5000, attr: { 智商: -3, 体力: -3, 财运: -3 }, desc: '系统收回了善意，只留下真实。' },
  { name: '地狱难度', money: -10000, attr: { 智商: -5, 体力: -5, 颜值: -5, 情商: -5, 财运: -5, 运气: -5 }, desc: '出生即困难模式，建议直接重开。' },
];

// ---------- 职业树（每条线有薪资系数、入职/危机/退休里程碑）----------
const JOBS = [
  { id: 'coder', name: '程序员', desc: '用头发换钱，用 bug 换 bug。',
    salary: S => 30000 + S.attrs.智商 * 900 + S.attrs.财运 * 600,
    crisis: '程序员·35岁优化', retire: S => 0.5 },
  { id: 'host', name: '主播', desc: '屏幕前的你，比现实更自信。',
    salary: S => 20000 + S.attrs.颜值 * 800 + S.attrs.情商 * 700 + S.attrs.财运 * 500,
    crisis: '主播·流量焦虑', retire: S => 0.3 },
  { id: 'civ', name: '公务员', desc: '稳定得像一杯放凉的白开水。',
    salary: S => 25000 + S.attrs.情商 * 600 + S.attrs.智商 * 400,
    crisis: '公务员·晋升卡壳', retire: S => 0.9 },
  { id: 'biz', name: '个体户', desc: '自己的老板，自己的打工仔。',
    salary: S => 20000 + S.attrs.财运 * 1500 + S.attrs.情商 * 500,
    crisis: '个体户·淡季危机', retire: S => 0.4 },
  { id: 'free', name: '自由职业', desc: '时间自由，穷得也自由。',
    salary: S => 18000 + S.attrs.智商 * 500 + S.attrs.财运 * 800 + S.attrs.颜值 * 300,
    crisis: '自由职业·灵感枯竭', retire: S => 0.3 },
  { id: 'factory', name: '工厂蓝领', desc: '流水线上的齿轮，转得稳也转得累。',
    salary: S => 22000 + S.attrs.体力 * 700 + S.attrs.财运 * 300,
    crisis: '蓝领·机器换人', retire: S => 0.7 },
];

// ---------- 技能（花经验学，影响部分事件）----------
const SKILLS = [
  { id: 'invest', name: '理财入门', cost: 30, desc: '看懂 K 线图，也看懂了亏损。' },
  { id: 'coding', name: '写代码', cost: 40, desc: '你写的不是 bug，是未发现的 feature。' },
  { id: 'sell', name: '销售话术', cost: 25, desc: '把梳子卖给和尚，你做得到。' },
  { id: 'cook', name: '做饭', cost: 15, desc: '自己做饭，省下的钱比赚的还多。' },
  { id: 'fit', name: '健身', cost: 20, desc: '肌肉是成年人最后的体面。' },
  { id: 'game', name: '游戏高手', cost: 20, desc: '你的人生没通关，但游戏通关了。' },
  { id: 'write', name: '写作', cost: 25, desc: '用文字换钱，也换来了甲方。' },
  { id: 'stock', name: '看盘', cost: 30, desc: '红绿之间，你学会了心跳。' },
  { id: 'social', name: '人脉经营', cost: 30, desc: '你认识的人，比认识你的人多。' },
  { id: 'psych', name: '心理自助', cost: 15, desc: '读完一堆书，焦虑少了一点。' },
  { id: 'startup', name: '创业思维', cost: 40, desc: '你看什么都像风口，也像坑。' },
  { id: 'diploma', name: '学历加持', cost: 50, desc: '一纸文凭，敲门砖也是天花板。' },
];

// ---------- 事件池 ----------
// stage: 童年/少年/青年/中年/老年；job: 职业专属；rel: 关系事件；announce: 系统公告
const EVENTS = [
  // ===== 童年 =====
  { id: 'kg1', stage: '童年', title: '幼儿园权力斗争', desc: '小班的孩子王之位虚位以待，你准备怎么上位？', choices: [
    { text: '武力镇压，当老大', effects: { 体力: 6, 颜值: -3 }, result: '你成了孩子王，但额头上多了个包。' },
    { text: '抱大腿，当跟班', effects: { 情商: 4, 运气: 3 }, result: '跟对了对的人，童年很安稳。' },
    { text: '独自玩积木', effects: { 智商: 5, 颜值: -2 }, result: '你搭出了全镇最高的塔，也搭出了社恐。' },
  ] },
  { id: 'kg2', stage: '童年', title: '第一次期末考试', desc: '人生第一次大考，家长比你还紧张。', choices: [
    { text: '认真复习考满分', effects: { 智商: 5 }, result: '你拿了小红花，也拿了近视。' },
    { text: '抄同桌作业', effects: { 情商: 3, 运气: -4 }, result: '一时爽，但老师看你的眼神变了。' },
    { text: '摆烂，快乐就好', effects: { 体力: 5, 智商: -2 }, result: '你保住了童年，丢了对成绩的敬畏。' },
  ] },
  { id: 'kg3', stage: '童年', title: '压岁钱去哪了', desc: '长辈发红包，但钱从来不经过你的手。', choices: [
    { text: '乖乖上交"保管"', effects: { 情商: 3, 财运: 2 }, result: '妈妈说帮你存着，至今未还。' },
    { text: '偷偷藏一点', effects: { 财运: 4, money: 2000 }, result: '你有了第一笔私房钱，心跳加速。' },
    { text: '全花买辣条', effects: { 颜值: 3 }, result: '你用零花钱买到了快乐，也买到了口臭。' },
  ] },
  { id: 'kg4', stage: '童年', title: '兴趣班轰炸', desc: '钢琴、奥数、书法、跆拳道，你妈的焦虑排满了周末。', choices: [
    { text: '全上，卷死同学', effects: { 智商: 6, 体力: -5 }, result: '你样样会一点，样样不精。' },
    { text: '装病逃避', effects: { 情商: 4, 体力: 3 }, result: '你学会了用演技换自由。' },
    { text: '反抗报一项', effects: { 情商: -3, 智商: 3 }, result: '你争取到了主权，也挨了骂。' },
  ] },
  { id: 'kg5', stage: '童年', title: '隔代宠溺', desc: '爷爷奶奶的糖，比爸妈的爱还甜。', choices: [
    { text: '尽情撒娇', effects: { 情商: 5, 体力: 3 }, result: '你在蜜罐里长大，也长了蛀牙。' },
    { text: '帮爷爷奶奶干活', effects: { 情商: 6, relations: { parents: 3 } }, result: '你成了家里最懂事的那一个。' },
    { text: '向爸妈打小报告', effects: { 情商: -3, 运气: -3 }, result: '你赢了 battles，输了血缘好感。' },
  ] },

  // ===== 少年 =====
  { id: 'sn1', stage: '少年', title: '中考分流', desc: '一半人上高中，一半人去职高，系统开始筛人了。', choices: [
    { text: '考上重点高中', effects: { 智商: 6, 颜值: 2 }, result: '你赢了第一局，代价是三年睡眠。' },
    { text: '去职高学技术', effects: { 体力: 6, 智商: -2 }, result: '你早早学会了手艺，也早早学会了抽烟。' },
    { text: '复读再战', effects: { 智商: 3, 体力: -5 }, result: '你用一年换了面子，丢了青春。' },
  ] },
  { id: 'sn2', stage: '少年', title: '暗恋同桌', desc: '青春期的悸动，你打算怎么处理？', choices: [
    { text: '勇敢表白', effects: { 情商: 6, 运气: -5 }, result: '被拒了，但你说出了口，勇士。' },
    { text: '写进日记', effects: { 智商: 3 }, result: '日记成了你最安全的树洞。' },
    { text: '默默憋着', effects: { 情商: -3, 颜值: 2 }, result: '你成了别人故事里的背景板。' },
  ] },
  { id: 'sn3', stage: '少年', title: '网吧初体验', desc: '烟雾缭绕的包夜，青春的味道。', choices: [
    { text: '沉迷无法自拔', effects: { 智商: -5, 体力: -3 }, result: '你练成了操作，荒废了学业。' },
    { text: '偶尔放松', effects: { 运气: 4 }, result: '张弛有度，你掌握了分寸。' },
    { text: '举报同学拿奖', effects: { 情商: 2, 颜值: -3 }, result: '你成了老师眼里的好孩子，同学眼里的叛徒。' },
  ] },
  { id: 'sn4', stage: '少年', title: '叛逆期降临', desc: '你说东，爸妈偏说西。', choices: [
    { text: '正面硬刚', effects: { 情商: -4, 体力: 3 }, result: '你赢了嘴仗，输了零花钱。' },
    { text: '表面乖巧', effects: { 情商: 5 }, result: '你学会了成年人的第一堂课：演。' },
    { text: '离家出走一天', effects: { 运气: -5, 体力: -5 }, result: '你走了三里就饿了，回家吃了顿骂。' },
  ] },
  { id: 'sn5', stage: '少年', title: '体测之痛', desc: '800 米、引体向上，体育老师的笑里藏刀。', choices: [
    { text: '咬牙跑完', effects: { 体力: 5 }, result: '你喘得像风箱，但及格了。' },
    { text: '装病免测', effects: { 体力: -2, 情商: 3 }, result: '你逃过了体测，没逃过发胖。' },
    { text: '苦练逆袭', effects: { 体力: 7, 智商: -2 }, result: '你用一个月换了及格，也换了肌肉。' },
  ] },
  { id: 'sn6', stage: '少年', title: '文理分科', desc: '向左是公式，向右是诗。系统让你选边站。', choices: [
    { text: '选理科', effects: { 智商: 5 }, result: '你进了理工男的预制菜流水线。' },
    { text: '选文科', effects: { 情商: 4, 颜值: 2 }, result: '你学会了把话说得好听。' },
    { text: '听爸妈的', effects: { 情商: 3, 智商: -2 }, result: '你的人生第一次，交给了别人。' },
  ] },

  // ===== 青年 =====
  { id: 'qn1', stage: '青年', title: '高考这道坎', desc: '千军万马过独木桥，系统给你发牌。', choices: [
    { text: '考上985', effects: { 智商: 8, 财运: 4, skills: ['diploma'] }, result: '你拿到了大厂入场券的半成品。' },
    { text: '普通本科', effects: { 智商: 4 }, result: '不功不过，日子还得自己过。' },
    { text: '落榜复读', effects: { 智商: -2, 运气: -3 }, result: '再来一年，心态先崩了。' },
    { text: '干脆创业', effects: { 财运: 6, money: -5000, skills: ['startup'] }, result: '年轻就是资本，也是赌注。' },
  ] },
  { id: 'qn2', stage: '青年', title: '大学恋爱', desc: '脱单还是单身，这是个问题。', choices: [
    { text: '谈一场恋爱', effects: { 情商: 6, 颜值: 3, money: -3000, relations: { partner: 'marry' } }, result: '你学会了付出，也学会了买单。（这局先定终身）' },
    { text: '专心单身', effects: { 智商: 4, 运气: 2 }, result: '你把时间给了自己，也给了游戏。' },
    { text: '海王养鱼', effects: { 情商: 5, 颜值: -2 }, result: '鱼塘很忙，真心很闲。' },
  ] },
  { id: 'qn3', stage: '青年', title: '第一份工作', desc: '走出象牙塔，社会给你第一记耳光。', choices: [
    { text: '挤进大厂', effects: { 智商: 5, 财运: 5, money: 20000, 体力: -5, skills: ['coding'] }, result: '薪资感人，发量吓人。' },
    { text: '小公司锻炼', effects: { 情商: 5, money: 8000 }, result: '啥都干，成长快，钱不多。' },
    { text: '继续啃老', effects: { 情商: -3 }, result: '你成功把"实习"变成了长期状态。' },
  ] },
  { id: 'qn4', stage: '青年', title: '租房遇中介', desc: '押金、服务费、看房费，花样比你多。', choices: [
    { text: '硬刚维权', effects: { 情商: 5, 财运: 2 }, result: '你拿回了钱，也练出了胆。' },
    { text: '忍气吞声', effects: { 情商: -2, money: -3000 }, result: '你用钱买了个教训。' },
    { text: '连夜跑路', effects: { 运气: 3 }, result: '你赢了自由，也丢了押金。' },
  ] },
  { id: 'qn5', stage: '青年', title: '股市初体验', desc: '别人恐惧我贪婪，别人贪婪我……被套。', choices: [
    { text: 'All in 梭哈', effects: { 财运: 10, money: -8000 }, result: '你体验了过山车，也体验了亏损。' },
    { text: '小赚即走', effects: { 财运: 5, money: 5000, skills: ['stock'] }, result: '落袋为安，你是少数清醒的人。' },
    { text: '只看不买', effects: { 智商: 3 }, result: '你躲过了一劫，也错过了故事。' },
  ] },
  { id: 'qn6', stage: '青年', title: '考研还是就业', desc: '学历通胀的年代，继续读书还是赶紧赚钱？', choices: [
    { text: '考研深造', effects: { 智商: 8, money: -10000, skills: ['diploma'] }, result: '你用三年换了一纸更贵的文凭。' },
    { text: '直接就业', effects: { 财运: 4, money: 10000 }, result: '你早一步进场，也早一步挨打。' },
    { text: '考公考研两手抓', effects: { 智商: 3, 体力: -5 }, result: '你忙成了陀螺，转得头晕。' },
  ] },
  { id: 'qn7', stage: '青年', title: '北漂还是回老家', desc: '一线城市的梦，和县城的安逸，你选哪个？', choices: [
    { text: '死守一线', effects: { 财运: 6, 体力: -6, money: -5000 }, result: '你在合租房里追梦，梦里有房贷。' },
    { text: '回县城躺平', effects: { 体力: 6, 情商: 3 }, result: '你用野心换了安稳，也换了闲话。' },
    { text: '杭州站稳脚跟', effects: { 财运: 7, money: 5000 }, result: '你选了互联网之都，也选了房价。' },
  ] },
  { id: 'qn8', stage: '青年', title: '体检前夕', desc: '你怕的不是报告，是报告上那个数字。', choices: [
    { text: '熬夜蹦迪压压惊', effects: { 体力: -6, 颜值: 2 }, result: '你用最贵的方式逃避焦虑。' },
    { text: '突击养生一周', effects: { 体力: 4 }, result: '临时抱佛脚，佛也尴尬。' },
    { text: '坦然面对', effects: { 情商: 4, 智商: 2 }, result: '你长大了，连害怕都学会了。' },
  ] },
  { id: 'qn9', stage: '青年', title: '同学会暴击', desc: '当年同桌开了宝马，你骑了共享单车来的。', choices: [
    { text: '假装混得不错', effects: { 情商: 4, money: -3000 }, result: '你用一顿饭维持了体面。' },
    { text: '坦然承认搬砖', effects: { 情商: 3, 运气: 3 }, result: '你赢了真实，也赢了轻松。' },
    { text: '提前离场', effects: { 情商: -3, 体力: 2 }, result: '你逃离了饭局，没逃过比较。' },
  ] },

  // ===== 中年 =====
  { id: 'zn1', stage: '中年', title: '被催婚', desc: '每逢佳节倍思亲，亲亲都问你结婚没。', choices: [
    { text: '乖乖相亲', effects: { 情商: 4, 颜值: -2 }, result: '相了八个，记住了零个。' },
    { text: '闪婚了事', effects: { 情商: 3, money: -20000, relations: { partner: 'marry' } }, result: '效率很高，磨合很长。' },
    { text: '正面硬抗', effects: { 情商: -5, 运气: 3 }, result: '你守住了自由，也守住了孤独。' },
  ] },
  { id: 'zn2', stage: '中年', title: '买房大决策', desc: '六个钱包凑首付，余生还房贷。', choices: [
    { text: '咬牙上车', effects: { 财运: -10, money: -300000, debt: 300000, house: 1, passive: { rent: 0 } }, result: '你有了家，也有了三十年房贷。' },
    { text: '躺平租房', effects: { 情商: 3, money: 5000 }, result: '你用自由换来了现金流。' },
    { text: '买两套投资', effects: { 财运: -15, money: -500000, debt: 500000, house: 1, passive: { rent: 4000 } }, req: { attrs: { 财运: 70 } }, result: '你成了包租公，也成了房奴plus。' },
  ] },
  { id: 'zn3', stage: '中年', title: '35岁职场危机', desc: '优化的刀，迟早落到每个人头上。', choices: [
    { text: '成功晋升', effects: { 智商: 5, money: 30000 }, result: '你爬上去了一级，也老了一岁。' },
    { text: '被优化了', effects: { 财运: -5, money: -10000, 体力: -5 }, result: '你拿到了补偿金，也拿到了失业。' },
    { text: '果断转行', effects: { 情商: 5, 智商: -3, job: '自由职业' }, result: '你从零开始，心态归零。' },
  ] },
  { id: 'zn4', stage: '中年', title: '养娃经济学', desc: '人类幼崽，碎钞机本机。', choices: [
    { text: '鸡娃到底', effects: { 情商: -5, money: -20000, 智商: 3, relations: { child: 'add' } }, result: '娃的分数上去了，你的发际线后退了。' },
    { text: '快乐放养', effects: { 情商: 5, money: -5000, relations: { child: 'add' } }, result: '娃快乐，你也轻松。' },
    { text: '坚定丁克', effects: { 财运: 5, money: 10000 }, result: '你把养娃的钱养了自己。' },
  ] },
  { id: 'zn5', stage: '中年', title: '中年危机发作', desc: '保温杯里泡枸杞，是投降也是和解。', choices: [
    { text: '买辆跑车', effects: { 颜值: 8, money: -100000 }, result: '回头率有了，存款没了。' },
    { text: '疯狂健身', effects: { 体力: 8, money: -5000, skills: ['fit'] }, result: '你练出了腹肌，也练出了贷款。' },
    { text: '开始冥想', effects: { 情商: 6, skills: ['psych'] }, result: '你与自己和解，钱包也和解了。' },
  ] },
  { id: 'zn6', stage: '中年', title: '职场站队', desc: '两个领导斗法，你站哪边？', choices: [
    { text: '站赢家', effects: { 情商: 5, money: 15000 }, result: '你押对了注，赢了年终。' },
    { text: '站输家', effects: { 情商: -4, 财运: -5 }, result: '你讲义气，系统不讲。' },
    { text: '两边都不得罪', effects: { 智商: 5, 体力: -3 }, result: '你活成了墙头草，也活了下来。' },
  ] },
  { id: 'zn7', stage: '中年', title: '父母生病', desc: '那个总说"我没事"的人，这次真有事了。', choices: [
    { text: '辞职陪护', effects: { 情商: 8, money: -20000, 体力: -6, relations: { parents: 10 } }, result: '你用时间和钱，换最后的陪伴。' },
    { text: '花钱请护工', effects: { 财运: -8, money: -30000, relations: { parents: 5 } }, result: '你用钱尽了孝，也尽了愧疚。' },
    { text: '远程问候', effects: { 情商: -4, relations: { parents: -5 } }, result: '你在群里发了朵花，心却空了。' },
  ] },
  { id: 'zn8', stage: '中年', title: '创业冲动', desc: '打工是不可能打工的，这辈子。', choices: [
    { text: 'all in 创业', effects: { 财运: 12, money: -50000, job: '个体户', skills: ['startup'] }, result: '你成了老板，也成了自己的甲方。' },
    { text: '副业试水', effects: { 财运: 6, money: 3000, 体力: -4, skills: ['sell'] }, result: '你用下班时间，换了一点可能。' },
    { text: '只想不做', effects: { 智商: -2 }, result: '你的创业，止步于朋友圈。' },
  ] },
  { id: 'zn9', stage: '中年', title: '年度体检（中年版）', desc: '报告单比工资单还厚。', choices: [
    { text: '一切正常', effects: { 体力: 5, 运气: 5 }, result: '你赢了基因彩票。' },
    { text: '小毛病一堆', effects: { 体力: -5, money: -5000, skills: ['psych'] }, result: '你开始研究保健品。' },
    { text: '查出大病', effects: { 体力: -15, money: -30000, debt: 20000 }, result: '你和系统，都沉默了。' },
  ] },
  { id: 'zn10', stage: '中年', title: '婚姻危机', desc: '七年之痒，十年之痛。', choices: [
    { text: '用心修复', effects: { 情商: 8, money: -5000, relations: { partner: 8 } }, result: '你修补了关系，也修补了自己。' },
    { text: '冷战到底', effects: { 情商: -5, 体力: -3, relations: { partner: -10 } }, result: '你赢了沉默，输了温度。' },
    { text: '一拍两散', effects: { 财运: -8, money: -30000, relations: { partner: 'divorce' } }, result: '你重获自由，也重获账单。' },
  ] },

  // ===== 老年 =====
  { id: 'ln1', stage: '老年', title: '退休生活', desc: '终于不用打卡了，但也没了收入。', choices: [
    { text: '领退休金躺平', effects: { 财运: 5, money: 10000, passive: { dividend: 2000 } }, result: '稳定现金流，系统最后的温柔。' },
    { text: '发挥余热打工', effects: { 体力: -8, money: 8000 }, result: '你比年轻人还能扛，也比他们更累。' },
    { text: '彻底摆烂', effects: { 体力: 5 }, result: '你活成了很多人羡慕的样子。' },
  ] },
  { id: 'ln2', stage: '老年', title: '广场舞江湖', desc: '黄昏恋和领舞之位，比职场还卷。', choices: [
    { text: '加入舞团', effects: { 情商: 6, 体力: 4 }, result: '你找到了新社交圈。' },
    { text: '嫌吵关门', effects: { 情商: -3 }, result: '你守住了清静，也守住了孤单。' },
    { text: '当上领舞', effects: { 情商: 8, 颜值: 3 }, result: '你成了小区顶流。' },
  ] },
  { id: 'ln3', stage: '老年', title: '年度体检（老年版）', desc: '报告单上的数字，比你更懂你的身体。', choices: [
    { text: '一切正常', effects: { 体力: 5, 运气: 5 }, result: '你赢了基因彩票。' },
    { text: '小毛病一堆', effects: { 体力: -5, money: -5000 }, result: '你开始研究保健品。' },
    { text: '查出大病', effects: { 体力: -15, money: -30000, debt: 20000 }, result: '你和系统，都沉默了。' },
  ] },
  { id: 'ln4', stage: '老年', title: '带孙焦虑', desc: '儿女甩给你一个碎钞机二代。', choices: [
    { text: '乐呵呵带', effects: { 情商: 6, 体力: -5, relations: { child: 5 } }, result: '你用退休金，养了第二代。' },
    { text: '拒绝带娃', effects: { 情商: -4, 体力: 5 }, result: '你守住了晚年，也守住了骂名。' },
  ] },
  { id: 'ln5', stage: '老年', title: '数字鸿沟', desc: '健康码、扫码点餐、手机支付，世界把你落下了。', choices: [
    { text: '逼自己学', effects: { 智商: 4, 情商: 3 }, result: '你学会了发朋友圈，也学会了孤独。' },
    { text: '找孙辈教', effects: { 情商: 5, relations: { child: 5 } }, result: '祖孙有了共同语言。' },
    { text: '拒绝数字化', effects: { 体力: 3, 财运: -2 }, result: '你活在了系统的盲区，也活在了自由里。' },
  ] },
  { id: 'ln6', stage: '老年', title: '老友离世', desc: '那个约你下棋的人，棋盘还摆着。', choices: [
    { text: '去送最后一程', effects: { 情商: 6, 体力: -3 }, result: '你送走了朋友，也送走了一段自己。' },
    { text: '默默怀念', effects: { 情商: 3, 体力: -2 }, result: '你在心里，和他下完了那盘棋。' },
  ] },

  // ===== 职业专属事件 =====
  { id: 'prog_qq', job: '程序员', stage: '青年', title: '996 福报', desc: '老板说 996 是福报，你信了，然后秃了。', choices: [
    { text: '硬扛', effects: { money: 20000, 体力: -10, 智商: 3 }, result: '你用头发换了绩效。' },
    { text: '摸鱼养生', effects: { 体力: 5, money: -5000 }, result: '你保住了命，也保住了边界。' },
    { text: '准备跑路', effects: { 情商: 4, 财运: 3 }, result: '你开始偷偷看机会。' },
  ] },
  { id: 'prog_35', job: '程序员', title: '35岁·优化名单', desc: 'HR 的名单上有你的工号，系统开始清场。', choices: [
    { text: '技术转型架构师', effects: { 智商: 6, money: 20000 }, req: { skills: ['coding'] }, result: '你用了真本事，躲过一劫。' },
    { text: '被优化拿赔偿', effects: { money: 50000, 财运: -5, 体力: -5 }, result: 'N+1 到手，青春不回头。' },
    { text: '转管理岗', effects: { 情商: 6, money: 15000 }, req: { attrs: { 情商: 70 } }, result: '你管人了，也管不住发际线。' },
  ] },
  { id: 'prog_anx', job: '程序员', stage: '中年', title: '技术焦虑', desc: '新框架层出不穷，你学的还没忘的快。', choices: [
    { text: '拼命学新', effects: { 智商: 5, 体力: -5, skills: ['coding'] }, result: '你追上了版本，追不上睡眠。' },
    { text: '躺平吃老本', effects: { 智商: -3, 体力: 3 }, result: '你用经验混着，也混着焦虑。' },
  ] },
  { id: 'host_crash', job: '主播', stage: '青年', title: '直播翻车', desc: '一句话说错，弹幕把你冲了。', choices: [
    { text: '硬刚黑粉', effects: { 颜值: -3, 情商: -4, money: -2000 }, result: '你赢得了嘴仗，输了流量。' },
    { text: '巧妙化解', effects: { 情商: 8, money: 5000 }, req: { attrs: { 情商: 70 } }, result: '你把危机变成了名场面。' },
    { text: '装傻卖萌', effects: { 颜值: 5, money: 2000 }, result: '观众吃这一套，你也就认了。' },
  ] },
  { id: 'host_boom', job: '主播', stage: '中年', title: '意外爆火', desc: '一条视频上了热门，粉丝暴涨。', choices: [
    { text: '接商单变现', effects: { 财运: 10, money: 40000 }, result: '流量终于变钱了。' },
    { text: '保持人设', effects: { 情商: 5, 颜值: 3 }, result: '你拒绝了快钱，守住了长期。' },
  ] },
  { id: 'host_35', job: '主播', title: '流量焦虑', desc: '算法变了，你的直播间空了。', choices: [
    { text: '换赛道', effects: { 财运: -5, 颜值: 4 }, result: '你追着风口跑，风口追着你吹。' },
    { text: '深耕内容', effects: { 智商: 4, 情商: 4 }, result: '你用内容对抗算法，输赢各半。' },
  ] },
  { id: 'civ_promote', job: '公务员', stage: '中年', title: '晋升公示', desc: '名单贴出来了，有你，也有你同事。', choices: [
    { text: '低调上任', effects: { 情商: 5, money: 10000 }, result: '你升了，也学会了不显。' },
    { text: '请客庆祝', effects: { 情商: 3, money: -5000 }, result: '你用一顿饭，巩固了关系。' },
  ] },
  { id: 'civ_35', job: '公务员', title: '晋升卡壳', desc: '前面的人不走，你的位子就空着。', choices: [
    { text: '耐心等', effects: { 情商: 4 }, result: '你熬成了资历，也熬成了背景。' },
    { text: '找关系', effects: { 财运: -5, money: -10000, 情商: 5 }, result: '你用了规则外的规则。' },
  ] },
  { id: 'biz_low', job: '个体户', stage: '中年', title: '淡季危机', desc: '三个月没开张，房租照付。', choices: [
    { text: '直播带货自救', effects: { 财运: 6, money: 5000, skills: ['sell'] }, result: '你把自己变成了招牌。' },
    { text: '关门止损', effects: { 财运: -8, money: -20000, job: '自由职业' }, result: '你关了店，也关了一段梦。' },
    { text: '硬撑', effects: { 体力: -5, debt: 20000 }, result: '你撑住了招牌，撑不住钱包。' },
  ] },
  { id: 'biz_35', job: '个体户', title: '实体之困', desc: '网购冲击下，你的店像孤岛。', choices: [
    { text: '转型线上', effects: { 财运: 8, money: 10000 }, req: { skills: ['sell'] }, result: '你上了岸，也上了网。' },
    { text: '守住实体', effects: { 体力: -5, 财运: -5 }, result: '你守着情怀，也守着亏损。' },
  ] },
  { id: 'free_block', job: '自由职业', stage: '青年', title: '甲方是爹', desc: '改了十八版，甲方说还是第一版好。', choices: [
    { text: '微笑改稿', effects: { 情商: 5, money: 3000 }, result: '你练出了职业假笑。' },
    { text: '加钱才改', effects: { 财运: 4, money: 5000, 情商: -3 }, result: '你守住了底线，也守住了穷。' },
  ] },
  { id: 'free_35', job: '自由职业', title: '灵感枯竭', desc: '截稿日就在明天，你的大脑一片空白。', choices: [
    { text: '硬憋出来', effects: { 智商: 4, 体力: -5 }, result: '你交了稿，也交了魂。' },
    { text: '找灵感旅行', effects: { 颜值: 3, money: -8000 }, result: '你用钱买了灵感，也买了拖延。' },
  ] },
  { id: 'fac_35', job: '工厂蓝领', title: '机器换人', desc: '新来的机械臂，比你快还不要社保。', choices: [
    { text: '学新设备', effects: { 智商: 5, 体力: -3 }, result: '你和机器做了同事。' },
    { text: '被淘汰', effects: { 财运: -5, money: -8000 }, result: '你输给了钢铁，赢了清醒。' },
  ] },

  // ===== 关系事件（rel）=====
  { id: 'rel_lose_parent', rel: 'lose_parent', title: '队友已离线：父母', desc: '那个总说"钱不够找我"的人，这次真的离线了。', choices: [
    { text: '好好告别', effects: { 情商: 6, 体力: -5 }, result: '你送走了最硬的靠山，也送走了童年。' },
    { text: '埋头工作麻痹', effects: { 智商: 3, 体力: -8, money: 5000 }, result: '你用忙碌盖住了痛，盖不住夜里的空。' },
  ] },
  { id: 'rel_lose_partner', rel: 'lose_partner', title: '队友已离线：伴侣', desc: '那个说"一起到老"的人，先撤了。', choices: [
    { text: '独自撑住', effects: { 情商: 5, 体力: -6 }, result: '你学会了和影子吃饭。' },
    { text: '重新出发', effects: { 情商: 4, 运气: 4, relations: { partner: 'marry' } }, result: '你关了一扇门，也开了一扇。' },
  ] },

  // ===== 系统公告（announce）=====
  { id: 'ann_maint', announce: true, title: '【系统公告】服务器维护', desc: '地球Online 将于今晚进行例行维护，期间部分因果律暂时失效。', choices: [
    { text: '理解并等待', effects: { 运气: 2 }, result: '你很懂事，系统记下了。' },
    { text: '吐槽两句', effects: { 情商: 1 }, result: '你骂了，维护照常。' },
  ] },
  { id: 'ann_event', announce: true, title: '【系统公告】现实版本更新', desc: 'v2.0 上线：房价上调、失业率微调、脱发率+20%。', choices: [
    { text: '淡定吃瓜', effects: { 情商: 2 }, result: '你早已免疫版本更新。' },
    { text: '连夜买房', effects: { 财运: -5, money: -50000, debt: 50000, house: 1 }, req: { attrs: { 财运: 60 } }, result: '你追涨杀跌，成了统计里的一粒沙。' },
  ] },
  { id: 'ann_patch', announce: true, title: '【系统公告】平衡性补丁', desc: '开发组表示：本次不削弱氪佬，只削弱你。', choices: [
    { text: '已读乱回', effects: { 运气: 1 }, result: '你笑了笑，继续搬砖。' },
  ] },
];

// ---------- 成就（hidden 为隐藏）----------
const ACHIEVEMENTS = [
  { id: 'rich', name: '小目标', desc: '资产突破一百万', cond: s => s.money >= 1000000 },
  { id: 'debt', name: '负翁', desc: '负债超过二十万', cond: s => s.debt >= 200000 },
  { id: 'face', name: '颜值即正义', desc: '颜值突破90', cond: s => s.attrs.颜值 >= 90 },
  { id: 'brain', name: '卷王', desc: '智商突破90', cond: s => s.attrs.智商 >= 90 },
  { id: 'social', name: '社牛', desc: '情商突破90', cond: s => s.attrs.情商 >= 90 },
  { id: 'iron', name: '铁人', desc: '体力突破90', cond: s => s.attrs.体力 >= 90 },
  { id: 'luck', name: '欧皇', desc: '运气突破90', cond: s => s.attrs.运气 >= 90 },
  { id: 'fortune', name: '财迷', desc: '财运突破90', cond: s => s.attrs.财运 >= 90 },
  { id: 'house', name: '有房一族', desc: '在这个世界有了块砖', cond: s => s.house === 1 },
  { id: 'long', name: '长命百岁', desc: '活到80岁', cond: s => s.age >= 80 },
  { id: 'spouse', name: '组队成功', desc: '找到了人生队友', cond: s => !!(s.relations.partner && s.relations.partner.alive) },
  { id: 'parent', name: '人类幼崽', desc: '拥有了后代', cond: s => s.relations.children.length > 0 },
  { id: 'slash', name: '斜杠青年', desc: '掌握3项以上技能', cond: s => Object.keys(s.skills).length >= 3 },
  { id: 'streak', name: '签到模范', desc: '连续签到满7天', cond: s => s.streak >= 7 },
  { id: 'reborn', name: '重生者', desc: '多周目游玩≥3局', cond: s => (s.meta && s.meta.plays >= 3) },
  { id: 'h_triple', name: '人生赢家原型', hidden: true, desc: '有房+资产>50万+颜值>80', cond: s => s.house === 1 && s.money >= 500000 && s.attrs.颜值 >= 80 },
  { id: 'h_debtfree', name: '无债一身轻', hidden: true, desc: '零负债活到80岁', cond: s => s.age >= 80 && s.debt === 0 },
  { id: 'h_god', name: '满级人类', hidden: true, desc: '六维全部≥90', cond: s => ATTRS.every(a => s.attrs[a] >= 90) },
];

// ---------- 结局（hidden 优先匹配，放前面）----------
const ENDINGS = [
  { id: 'h_reborn', title: '轮回之主', hidden: true, desc: '你死了一次又一次，却比谁都懂这个游戏。多周目满级，传说级玩家。', cond: s => s.meta && s.meta.plays >= 3 && s.score >= 800 },
  { id: 'h_god', title: '完美存档', hidden: true, desc: '六维全满，你通关了地球Online 的隐藏结局。', cond: s => ATTRS.every(a => s.attrs[a] >= 90) },
  { id: 'h_triple', title: '人生赢家·真', hidden: true, desc: '有房、有钱、有颜值——你活成了别人朋友圈里的那种人。', cond: s => s.house === 1 && s.money >= 1000000 && s.attrs.颜值 >= 85 },
  { id: 'early', title: '提前退服', desc: '本局过早结束。系统提示：下次注意身体，别硬撑。', cond: s => s.age < 40 },
  { id: 'winner', title: '人生赢家', desc: '世俗意义上的成功你都拿到了，只是头发所剩无几。', cond: s => s.money >= 1000000 && s.house === 1 && s.attrs.颜值 >= 70 },
  { id: 'brainy', title: '卷王之王', desc: '你把人生玩成了硬核副本，并且通关了。', cond: s => s.attrs.智商 >= 90 && s.attrs.体力 >= 60 },
  { id: 'broke', title: '杠杆玩家', desc: '你用一生证明了：杠杆虽好，慎用以身试法。', cond: s => s.debt >= 200000 },
  { id: 'zen', title: '佛系玩家', desc: '你没赢，但也没怎么输。挺好。', cond: s => s.attrs.情商 >= 70 && s.money < 200000 },
  { id: 'alone', title: '孤狼玩家', desc: '无伴侣、无密友，你把自己活成了一支队伍。', cond: s => !(s.relations.partner && s.relations.partner.alive) && s.relations.friends.int < 40 },
  { id: 'npc', title: '平凡的NPC', desc: '你安稳地走完了这一局。没人记得你，但你记得自己。', cond: s => true },
];

// ---------- 段位（按评分）----------
const RANKS = [
  { min: 0, name: '青铜玩家', color: '#a0683a' },
  { min: 200, name: '白银玩家', color: '#b9c0c9' },
  { min: 400, name: '黄金玩家', color: '#e6b422' },
  { min: 600, name: '铂金玩家', color: '#5fd0c5' },
  { min: 800, name: '钻石玩家', color: '#5aa9ff' },
  { min: 1000, name: '王者玩家', color: '#ef6bd0' },
];

// ---------- 系统公告文案（备用，事件已含）----------
const ANNOUNCEMENTS = [
  '地球Online 提醒您：今日宜躺平，忌内耗。',
  '【维护】因果律服务器将于今晚临时维护。',
  '版本 v2.0：脱发率 +20%，房价 +15%。',
];

// 抽卡十连文案
const GACHA_LINES = [
  '正在连接命运服务器……',
  '抽取本命天赋中……',
  'RNGesus 正在掷骰子……',
  '检测到非酋波动，正在安抚……',
];

// =================== v3 新玩法数据 ===================

// 交易所（股市）
const STOCK = { name: '地球指数', start: 100 };

// 命运轮盘
const WHEEL = [
  { label: '天降横财', effects: { money: 20000, 运气: 3 }, result: '系统给你发了个红包，别问为什么。' },
  { label: '鬼故事', effects: { 体力: -6 }, result: '你做了个噩梦，醒来比睡前更累。' },
  { label: '桃花朵朵', effects: { 颜值: 3, 情商: 3 }, result: '今天镜子里的你，格外顺眼。' },
  { label: '灵光一闪', effects: { 智商: 4, exp: 10 }, result: '你突然想通了一个困扰已久的 bug。' },
  { label: '破财消灾', effects: { money: -10000, 运气: 2 }, result: '钱没了，但好像避了更大的坑。' },
  { label: '贵人点拨', effects: { 财运: 4, 情商: 2 }, result: '一个陌生人的话，点醒了你。' },
  { label: '白嫖获利', effects: { money: 5000 }, result: '你白捡了一笔，心情大好。' },
  { label: '再来一次', effects: {}, result: '轮盘卡了一下，免费再转一圈。' },
];

// 高考答题（迷你游戏）
const QUIZ = [
  { q: '「996」指的是？', a: ['早9晚9每周6', '9点上班6点下班', '9块9包邮', '九转大肠'], ans: 0 },
  { q: '以下哪个不是编程语言？', a: ['Python', 'Java', 'C++', '康师傅'], ans: 3 },
  { q: '股市里的「韭菜」通常指？', a: ['被割的散户', '一种蔬菜', '割草机', '绿帽子'], ans: 0 },
  { q: '「内卷」最贴近的反义词是？', a: ['躺平', '外卷', '卷心菜', '卷尺'], ans: 0 },
  { q: '房产证最核心的作用是？', a: ['证明你有房', '当扇子', '垫桌脚', '包辣条'], ans: 0 },
  { q: '「PUA」原意最接近？', a: ['情感操控', '一个品牌', '一种做饭方式', '打游戏术语'], ans: 0 },
];

// 阶段委托（每进入新阶段随机抽一个，完成给奖励）
const QUESTS = {
  '童年': [
    { text: '把智商练到 60', cond: s => s.attrs.智商 >= 60, reward: { exp: 20, attrs: { 智商: 2 } } },
    { text: '把体力练到 60', cond: s => s.attrs.体力 >= 60, reward: { exp: 20, attrs: { 体力: 2 } } },
  ],
  '少年': [
    { text: '把情商练到 60', cond: s => s.attrs.情商 >= 60, reward: { exp: 25, attrs: { 情商: 3 } } },
    { text: '攒够 ¥10,000', cond: s => s.money >= 10000, reward: { money: 3000, exp: 10 } },
  ],
  '青年': [
    { text: '年薪达到 ¥15万', cond: s => s.salary >= 150000, reward: { exp: 30, attrs: { 财运: 3 } } },
    { text: '掌握 3 项以上技能', cond: s => Object.keys(s.skills).length >= 3, reward: { exp: 40, money: 5000 } },
  ],
  '中年': [
    { text: '资产突破 ¥50万', cond: s => s.money >= 500000, reward: { money: 20000, exp: 30 } },
    { text: '有房且负债 < ¥10万', cond: s => s.house === 1 && s.debt < 100000, reward: { exp: 30, attrs: { 情商: 3 } } },
  ],
  '老年': [
    { text: '活到 75 岁且体力 > 40', cond: s => s.age >= 75 && s.attrs.体力 > 40, reward: { attrs: { 体力: 5 }, exp: 20 } },
  ],
};

