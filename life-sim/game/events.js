// Life Odds — 事件池（100 张基础 + 50 张扩展）
import { EXTRA_EVENTS } from './events-extra2.js';
// Life Odds — 事件池 v0.2
// 同一年龄有多个事件，每局随机抽一个；when 为前置条件，flags 产生延迟后果。
// 所有概率来自 design/knowledge.json 中的规则，数值为教学用简化样本。

const o = (label, note, delta, p, flags) => ({ label, note, delta, p, flags });
const E = (id, age, rule, mechanism, zh, en, extra = {}) => ({ id, age, rule, mechanism, zh, en, ...extra });

export const EVENTS = [
  // ---------- 0–8 岁：起点与早期投入 ----------
  E('e_family', 3, 'K1', 'K3',
    { title: '家的底色', body: '你还不会说话。家庭收入和父母的教育，已经决定了你接下来十年能接触到什么。', options: [
      o('被认真陪伴', '稳定照护提升安全感', { relations: 8, mental: 6 }, .35),
      o('常常独自玩耍', '资源与时间的约束', { relations: -4, mental: -6 }, .65)
    ] },
    { title: 'The colour of home', body: 'You cannot speak yet. Family income and parental education already shape the next decade.', options: [
      o('Receive steady care', 'Stable care raises security', { relations: 8, mental: 6 }, .35),
      o('Often play alone', 'Constraints on time and resources', { relations: -4, mental: -6 }, .65)
    ] }),

  E('e_nutrition', 3, 'K2', 'K2',
    { title: '第一口饭', body: '营养不是奢侈品。儿童期的营养缺口会写进身高、免疫力和之后几十年的教育表现。', options: [
      o('营养充足', '早期营养降低后期疾病风险', { health: 8, edu: 1 }, .6, { nourished: true }),
      o('长期营养不良', '延迟后果会跟随一生', { health: -12, edu: -1 }, .4, { malnutrition: true })
    ] },
    { title: 'The first meal', body: 'Nutrition is not a luxury. Early gaps are written into height, immunity and later school performance.', options: [
      o('Adequate nutrition', 'Lowers later disease risk', { health: 8, edu: 1 }, .6, { nourished: true }),
      o('Chronic undernutrition', 'A delayed consequence for life', { health: -12, edu: -1 }, .4, { malnutrition: true })
    ] }),

  E('e_vaccine', 4, 'K5', 'K2',
    { title: '一支疫苗', body: '疫苗可及性取决于你出生地的卫生系统。同样的病原体，结局并不相同。', options: [
      o('按时接种', '公共卫生服务改变死亡风险', { health: 10 }, .75, { vaccinated: true }),
      o('错过接种', '疾病负担落回个人', { health: -10 }, .25)
    ] },
    { title: 'One vaccine', body: 'Access depends on the health system you were born into. The same pathogen has different endings.', options: [
      o('Vaccinated on time', 'Public health changes mortality risk', { health: 10 }, .75, { vaccinated: true }),
      o('Missed vaccination', 'The burden falls on the individual', { health: -10 }, .25)
    ] }),

  E('e_language', 5, 'K3', 'K3',
    { title: '家里的语言', body: '父母与你说话的多少，会变成你入学时的词汇量差距——它比学费更早发生。', options: [
      o('大量对话与阅读', '词汇环境决定起跑线', { edu: 2, relations: 4 }, .6),
      o('很少被交谈', '隐性差距在入学时显现', { edu: -1, mental: -3 }, .4)
    ] },
    { title: 'Language at home', body: 'How much your parents talk to you becomes a vocabulary gap before school even starts.', options: [
      o('Lots of conversation and books', 'Vocabulary environment sets the starting line', { edu: 2, relations: 4 }, .6),
      o('Little conversation', 'An invisible gap appears at enrolment', { edu: -1, mental: -3 }, .4)
    ] }),

  E('e_school', 6, 'K3', 'K3',
    { title: '第一间教室', body: '该上学了。义务教育覆盖面取决于你出生的国家，能否持续就读还取决于家里是否需要你帮忙。', options: [
      o('继续读书', '义务教育与家庭资源', { edu: 2, mental: -3 }, .75),
      o('留在家中帮忙', '短期收入换取长期教育', { wealth: 2, edu: -1, relations: 4 }, .25)
    ] },
    { title: 'The first classroom', body: 'Enrolment depends on your country; staying depends on whether your family needs your help.', options: [
      o('Keep studying', 'Compulsory schooling and family resources', { edu: 2, mental: -3 }, .75),
      o('Stay home and help', 'Short-term income for long-term education', { wealth: 2, edu: -1, relations: 4 }, .25)
    ] }),

  E('e_teacher', 6, 'K3', 'K3',
    { title: '遇到一位老师', body: '师资分配是不平等的。好老师能改变一个孩子对「自己能学什么」的判断。', options: [
      o('得到耐心指导', '教育质量影响自我预期', { edu: 2, mental: 6 }, .55),
      o('被忽视', '期待降低会自我实现', { edu: -1, mental: -5 }, .45)
    ] },
    { title: 'A teacher', body: 'Teacher quality is unequally distributed. A good teacher changes what a child believes they can learn.', options: [
      o('Patient guidance', 'Quality shapes expectations', { edu: 2, mental: 6 }, .55),
      o('Overlooked', 'Lower expectations can self-fulfil', { edu: -1, mental: -5 }, .45)
    ] }),

  E('e_meals', 7, 'K6', 'K3',
    { title: '学校午餐', body: '一顿免费午餐既改善营养，也提高出勤率。制度把家庭差距部分抹平。', options: [
      o('有营养餐计划', '公共政策抵消部分家庭差距', { health: 6, edu: 1 }, .85, { nourished: true }),
      o('需要自带食物', '差距被带进教室', { health: -3, edu: -1 }, .15)
    ] },
    { title: 'School lunch', body: 'A free meal improves both nutrition and attendance. Institutions partly flatten family differences.', options: [
      o('A school meals programme', 'Policy offsets some family gaps', { health: 6, edu: 1 }, .85, { nourished: true }),
      o('Bring your own food', 'Inequality walks into the classroom', { health: -3, edu: -1 }, .15)
    ] },
    { when: (life) => life.policy.education || life.family < .5 }),

  E('e_peer', 9, 'K8', 'K7',
    { title: '同伴', body: '你身边孩子的父母是谁，会悄悄影响你对「正常」的定义。', options: [
      o('稳定的朋友', '社会支持从童年开始', { relations: 6, mental: 4 }, .65),
      o('频繁冲突', '早期压力影响心理健康', { relations: -5, mental: -6 }, .35)
    ] },
    { title: 'Peers', body: 'Who your friends’ parents are quietly defines what feels “normal”.', options: [
      o('Steady friends', 'Social support starts early', { relations: 6, mental: 4 }, .65),
      o('Frequent conflict', 'Early stress affects mental health', { relations: -5, mental: -6 }, .35)
    ] }),

  E('e_digital', 10, 'K4', 'K3',
    { title: '屏幕与网络', body: '信息获取能力正在变成新的不平等维度。它在学校之外继续拉开差距。', options: [
      o('有设备与网络', '信息资源扩大学习机会', { edu: 2, status: 3 }, .7),
      o('信息匮乏', '差距在课外扩大', { edu: -1, status: -2 }, .3)
    ] },
    { title: 'Screens and networks', body: 'Access to information is a new dimension of inequality, widening gaps outside school.', options: [
      o('Devices and connectivity', 'Information expands opportunity', { edu: 2, status: 3 }, .7),
      o('Information scarcity', 'The gap grows outside school', { edu: -1, status: -2 }, .3)
    ] }),

  E('e_shock_child', 12, 'K6', 'K6',
    { title: '家里的变故', body: '家庭遭遇冲击时，有没有社会保障兜底，决定了孩子是否被迫退学。', options: [
      o('制度托住家庭', '社会保障降低代际传递', { wealth: 2, edu: 1 }, .65),
      o('自己扛', '冲击直接传给孩子', { wealth: -4, edu: -2, mental: -5 }, .35)
    ] },
    { title: 'A household shock', body: 'When a family is hit, social insurance decides whether a child has to leave school.', options: [
      o('Institutions catch the family', 'Insurance weakens intergenerational transmission', { wealth: 2, edu: 1 }, .65),
      o('Carry it alone', 'The shock passes to the child', { wealth: -4, edu: -2, mental: -5 }, .35)
    ] },
    { when: (life) => life.family < .6 || life.policy.insurance }),

  E('e_move', 12, 'K1', 'K4',
    { title: '搬迁', body: '迁徙改变你接触到的学校、医院和劳动力市场。它是概率的重新洗牌。', options: [
      o('搬到更大的城市', '机会更多，成本也更高', { edu: 2, status: 4, relations: -4 }, .55),
      o('留在原地', '关系稳定，机会有限', { relations: 5, mental: 3 }, .45)
    ] },
    { title: 'Moving', body: 'Migration reshapes the schools, hospitals and labour markets you can reach.', options: [
      o('Move to a larger city', 'More opportunity, higher cost', { edu: 2, status: 4, relations: -4 }, .55),
      o('Stay put', 'Stable ties, fewer options', { relations: 5, mental: 3 }, .45)
    ] }),

  // ---------- 15–30 岁：分流与起步 ----------
  E('e_exam', 15, 'K7', 'K3',
    { title: '分流', body: '一次考试把你推向不同轨道。它并不直接决定命运，但会改变后面的概率。', options: [
      o('准备升学', '教育回报需要长期投入', { edu: 2, mental: -6 }, .6),
      o('尽早工作', '提前进入劳动力市场', { wealth: 4, edu: -1, status: -2 }, .4)
    ] },
    { title: 'The stream', body: 'An exam sorts you onto tracks. It shifts odds rather than deciding fate.', options: [
      o('Prepare for further study', 'Returns require long investment', { edu: 2, mental: -6 }, .6),
      o('Start working early', 'Enter the labour market early', { wealth: 4, edu: -1, status: -2 }, .4)
    ] }),

  E('e_apprentice', 15, 'K3', 'K3',
    { title: '学徒制', body: '在有些国家，手工艺训练是另一条高质量路径。它绕过了学历，但没有绕过技能。', options: [
      o('进入学徒制', '技能积累也是人力资本', { edu: 1, status: 3, wealth: 2 }, .65),
      o('继续普通教育', '学历路径更通用', { edu: 2, mental: -2 }, .35)
    ] },
    { title: 'Apprenticeship', body: 'In some countries skilled trades are another high-quality path — bypassing credentials, not skills.', options: [
      o('Enter an apprenticeship', 'Skills are human capital too', { edu: 1, status: 3, wealth: 2 }, .65),
      o('Stay in general education', 'A more portable credential', { edu: 2, mental: -2 }, .35)
    ] }),

  E('e_teen_health', 16, 'K5', 'K2',
    { title: '青少年健康', body: '意外伤害与心理健康问题在这一阶段超过传染病，成为主要风险。', options: [
      o('获得健康教育', '预防比治疗便宜', { health: 6, mental: 4 }, .7),
      o('风险行为', '短期刺激，长期代价', { health: -8, mental: -4 }, .3)
    ] },
    { title: 'Adolescent health', body: 'Injury and mental health now exceed infectious disease as the main risks.', options: [
      o('Health education', 'Prevention is cheaper than treatment', { health: 6, mental: 4 }, .7),
      o('Risk-taking', 'Short-term thrill, long-term cost', { health: -8, mental: -4 }, .3)
    ] }),

  E('e_migration', 18, 'K4', 'K4',
    { title: '跨国迁徙', body: '移民是收入差距最大的一次套利，也是风险最大的一次。政策决定谁能承担失败。', options: [
      o('出国工作', '收入跃升，保障下降', { wealth: 18, status: 6, relations: -8 }, .4),
      o('留在本地', '稳定但增长慢', { wealth: 5, relations: 6 }, .6)
    ] },
    { title: 'Crossing borders', body: 'Migration is the largest arbitrage on income differences — and the largest risk.', options: [
      o('Work abroad', 'Income jumps, protection falls', { wealth: 18, status: 6, relations: -8 }, .4),
      o('Stay local', 'Stable, slower growth', { wealth: 5, relations: 6 }, .6)
    ] },
    { when: (life) => life.country.gdp < 12000 }),

  E('e_service', 18, 'K6', 'K6',
    { title: '服役或公共服务', body: '公共义务可能打断教育，也可能提供技能与保障。', options: [
      o('履行义务', '纪律与福利并存', { health: 3, status: 4, edu: -1 }, .6),
      o('寻找替代路径', '保留教育连续性', { edu: 2, mental: -2 }, .4)
    ] },
    { title: 'Service', body: 'A public obligation can interrupt schooling — or provide skills and protection.', options: [
      o('Fulfil the obligation', 'Discipline plus benefits', { health: 3, status: 4, edu: -1 }, .6),
      o('Find an alternative', 'Keep education continuous', { edu: 2, mental: -2 }, .4)
    ] }),

  E('e_job', 21, 'K4', 'K4',
    { title: '第一份工作', body: '工资分布不是一条线。教育和家庭背景决定你更可能落在哪一段。', options: [
      o('稳妥的岗位', '较低方差的收入', { wealth: 8, status: 5, mental: 2 }, .7),
      o('高风险的机会', '高方差：可能很好，也可能很差', { wealth: 18, status: 8, mental: -5 }, .3)
    ] },
    { title: 'The first job', body: 'Wages are not a single line. Education and family background shift where you land.', options: [
      o('A steady job', 'Lower variance income', { wealth: 8, status: 5, mental: 2 }, .7),
      o('A risky opportunity', 'High variance', { wealth: 18, status: 8, mental: -5 }, .3)
    ] }),

  E('e_informal', 21, 'K4', 'K4',
    { title: '非正规就业', body: '没有合同的工作今天有现金，明天没有保障。它是许多人的默认选项。', options: [
      o('接受日结工作', '现金到手，风险自担', { wealth: 6, health: -4 }, .55),
      o('寻找正式岗位', '门槛更高但更稳', { wealth: 3, status: 5, edu: 1 }, .45)
    ] },
    { title: 'Informal work', body: 'Work without a contract pays cash today and offers no protection tomorrow.', options: [
      o('Take daily work', 'Cash now, risk later', { wealth: 6, health: -4 }, .55),
      o('Look for formal work', 'Higher bar, more stability', { wealth: 3, status: 5, edu: 1 }, .45)
    ] },
    { when: (life) => life.country.gdp < 15000 }),

  E('e_study', 24, 'K3', 'K3',
    { title: '继续深造', body: '高等教育回报平均为正，但方差很大。是否值得，取决于你能否承受失败。', options: [
      o('读研或考证', '人力资本再投资', { edu: 3, wealth: -8, status: 5 }, .6),
      o('全职积累经验', '在岗学习', { wealth: 10, edu: 1 }, .4)
    ] },
    { title: 'Further study', body: 'Higher education pays on average but with high variance. Whether it is worth it depends on downside tolerance.', options: [
      o('Graduate study or certification', 'Reinvest in human capital', { edu: 3, wealth: -8, status: 5 }, .6),
      o('Work full time', 'Learn on the job', { wealth: 10, edu: 1 }, .4)
    ] }),

  E('e_love', 27, 'K2', 'K2',
    { title: '亲密关系', body: '关系质量是一种被低估的健康变量。它不会立刻兑现，但会在几十年后体现。', options: [
      o('投入经营', '社会支持降低压力', { relations: 12, mental: 8 }, .65),
      o('专注事业', '时间配置的取舍', { wealth: 10, status: 6, relations: -6 }, .35)
    ] },
    { title: 'Intimacy', body: 'Relationship quality is an underrated health variable that pays off decades later.', options: [
      o('Invest in the relationship', 'Social support lowers stress', { relations: 12, mental: 8 }, .65),
      o('Focus on career', 'A trade-off in time', { wealth: 10, status: 6, relations: -6 }, .35)
    ] }),

  E('e_marriage', 27, 'K6', 'K4',
    { title: '婚姻的制度环境', body: '婚姻带来的经济保障高度依赖法律与福利制度。同样结婚，结局不同。', options: [
      o('进入稳定关系', '制度提供共同保障', { wealth: 6, relations: 8 }, .6),
      o('保持独立', '自主性更高，缓冲更少', { mental: 6, wealth: -2 }, .4)
    ] },
    { title: 'The institution of marriage', body: 'Economic security from marriage depends heavily on law and welfare. Same wedding, different outcome.', options: [
      o('Enter a stable partnership', 'Institutions provide shared protection', { wealth: 6, relations: 8 }, .6),
      o('Stay independent', 'More autonomy, less buffer', { mental: 6, wealth: -2 }, .4)
    ] }),

  E('e_network', 29, 'K8', 'K7',
    { title: '人脉的错觉', body: '你看到成功者的故事，是因为失败者不讲述。关系网的价值也常被这样高估。', options: [
      o('主动维护弱关系', '信息流动带来机会', { status: 6, wealth: 4 }, .6),
      o('只依赖熟人', '信息闭环', { relations: 4, status: -2 }, .4)
    ] },
    { title: 'The illusion of networks', body: 'You hear winners’ stories because losers do not tell them. Network value is overstated the same way.', options: [
      o('Maintain weak ties', 'Information flow creates opportunity', { status: 6, wealth: 4 }, .6),
      o('Rely on close circles', 'An information loop', { relations: 4, status: -2 }, .4)
    ] }),

  // ---------- 30–50 岁：冲击与积累 ----------
  E('e_housing', 30, 'K4', 'K4',
    { title: '买房还是租房', body: '房价收入比决定了「努力」能否转化为资产。同样的储蓄在不同城市价值不同。', options: [
      o('贷款买房', '杠杆放大收益与风险', { wealth: 10, mental: -4 }, .6),
      o('长期租赁', '灵活但缺乏资产积累', { wealth: 2, mental: 5 }, .4)
    ] },
    { title: 'Buy or rent', body: 'The price-to-income ratio decides whether effort becomes an asset.', options: [
      o('Buy with a mortgage', 'Leverage magnifies gains and risk', { wealth: 10, mental: -4 }, .6),
      o('Rent long term', 'Flexible, little asset growth', { wealth: 2, mental: 5 }, .4)
    ] }),

  E('e_startup', 30, 'K7', 'K7',
    { title: '创业的诱惑', body: '幸存者偏差让创业看起来总是成功。你看到的是活下来的公司。', options: [
      o('尝试创业', '高失败率，高上限', { wealth: 20, status: 10, mental: -8 }, .3),
      o('留在稳定岗位', '低方差路径', { wealth: 6, status: 3 }, .7)
    ] },
    { title: 'The startup lure', body: 'Survivorship bias makes entrepreneurship look always successful. You only see the survivors.', options: [
      o('Start a company', 'High failure rate, high ceiling', { wealth: 20, status: 10, mental: -8 }, .3),
      o('Stay in a stable job', 'Low-variance path', { wealth: 6, status: 3 }, .7)
    ] }),

  E('e_illness', 33, 'K5', 'K5',
    { title: '一次生病', body: '同一种病，在不同国家的结局并不相同。可及的医疗把概率改写成结果。', options: [
      o('及时就医', '医疗可及性改变结局', { wealth: -8, health: 10 }, .7),
      o('扛过去', '省下的钱可能换来更大损失', { wealth: 3, health: -12, mental: -4 }, .3)
    ] },
    { title: 'An illness', body: 'Access to care turns a probability into a result.', options: [
      o('Seek care early', 'Access changes the outcome', { wealth: -8, health: 10 }, .7),
      o('Wait it out', 'Saving money may cost more later', { wealth: 3, health: -12, mental: -4 }, .3)
    ] }),

  E('e_mental', 33, 'K6', 'K2',
    { title: '心理的裂缝', body: '心理健康服务的可及性，决定了压力是否变成长期疾病。', options: [
      o('寻求专业帮助', '早期干预降低长期成本', { mental: 12, wealth: -6 }, .65),
      o('独自承受', '压力累积影响健康', { mental: -10, health: -5 }, .35)
    ] },
    { title: 'A crack in mental health', body: 'Access to care decides whether stress becomes a chronic condition.', options: [
      o('Seek professional help', 'Early intervention lowers lifetime cost', { mental: 12, wealth: -6 }, .65),
      o('Cope alone', 'Stress accumulates', { mental: -10, health: -5 }, .35)
    ] }),

  E('e_accident', 33, 'K5', 'K2',
    { title: '意外', body: '交通安全、劳动保护和急救体系，把同一场事故变成不同的结局。', options: [
      o('完善的安全措施', '制度降低事故伤害', { health: 6, wealth: -2 }, .75),
      o('缺乏保护', '风险由个人承担', { health: -14, wealth: -6 }, .25)
    ] },
    { title: 'An accident', body: 'Road safety, labour protection and emergency care turn the same crash into different endings.', options: [
      o('Strong safety measures', 'Institutions reduce harm', { health: 6, wealth: -2 }, .75),
      o('Little protection', 'Risk falls on the individual', { health: -14, wealth: -6 }, .25)
    ] }),

  E('e_parent', 34, 'K3', 'K3',
    { title: '成为父母', body: '下一代起跑线的差异，从这里开始复制。', options: [
      o('投入时间与教育', '代际传递', { wealth: -10, relations: 10, mental: 4 }, .6),
      o('把精力投入工作', '代际传递的另一种路径', { wealth: 12, status: 6, relations: -6 }, .4)
    ] },
    { title: 'Becoming a parent', body: 'Differences in the next generation’s starting line begin here.', options: [
      o('Invest time and education', 'Intergenerational transmission', { wealth: -10, relations: 10, mental: 4 }, .6),
      o('Put energy into work', 'Another path of transmission', { wealth: 12, status: 6, relations: -6 }, .4)
    ] }),

  E('e_childcare', 36, 'K6', 'K6',
    { title: '托育', body: '托育服务决定父母（尤其是母亲）能否持续工作。它是劳动力市场的一部分。', options: [
      o('有公共托育', '制度释放劳动供给', { wealth: 8, mental: 4, status: 4 }, .7),
      o('家庭自行照护', '机会成本由家庭承担', { wealth: -6, relations: 4 }, .3)
    ] },
    { title: 'Childcare', body: 'Childcare determines whether parents — especially mothers — can keep working.', options: [
      o('Public childcare', 'Institutions release labour supply', { wealth: 8, mental: 4, status: 4 }, .7),
      o('Family care only', 'Opportunity cost falls on the household', { wealth: -6, relations: 4 }, .3)
    ] },
    { when: (life) => life.choices.some(c => c.eventId === 'e_parent') || life.policy.insurance }),

  E('e_save', 38, 'K6', 'K6',
    { title: '存钱还是消费', body: '储蓄不是美德，而是对冲坏运气的工具。它能否生效，取决于你有没有社会保障兜底。', options: [
      o('建立储蓄', '自我保险', { wealth: 12, mental: -2 }, .65),
      o('及时享受', '当下效用', { mental: 10, relations: 4 }, .35)
    ] },
    { title: 'Save or spend', body: 'Savings are a hedge against bad luck, not a virtue.', options: [
      o('Build savings', 'Self-insurance', { wealth: 12, mental: -2 }, .65),
      o('Enjoy today', 'Present utility', { mental: 10, relations: 4 }, .35)
    ] }),

  E('e_promotion', 41, 'K4', 'K4',
    { title: '晋升', body: '组织内部的晋升既看能力，也看是否留在组织里。留存本身是一种回报。', options: [
      o('深耕现岗位', '资历与内部网络', { wealth: 10, status: 8, edu: 1 }, .65),
      o('跳槽', '外部定价可能更高', { wealth: 14, status: 4, relations: -3 }, .35)
    ] },
    { title: 'Promotion', body: 'Promotion depends on ability and on staying. Tenure is itself a return.', options: [
      o('Deepen the current role', 'Seniority and internal networks', { wealth: 10, status: 8, edu: 1 }, .65),
      o('Switch employer', 'External pricing may be higher', { wealth: 14, status: 4, relations: -3 }, .35)
    ] }),

  E('e_burnout', 41, 'K7', 'K7',
    { title: '倦怠', body: '高收入并不等于高幸福感。边际效用递减在收入之外同样成立。', options: [
      o('降低工作强度', '用收入换健康', { wealth: -8, health: 8, mental: 10 }, .6),
      o('继续冲刺', '忽略信号', { wealth: 12, health: -8, mental: -10 }, .4)
    ] },
    { title: 'Burnout', body: 'High income is not high wellbeing. Diminishing returns apply beyond money.', options: [
      o('Reduce intensity', 'Trade income for health', { wealth: -8, health: 8, mental: 10 }, .6),
      o('Keep pushing', 'Ignore the signals', { wealth: 12, health: -8, mental: -10 }, .4)
    ] }),

  E('e_loss', 45, 'K6', 'K6',
    { title: '失业', body: '一次冲击能不能被吸收，取决于储蓄、家庭与制度三层缓冲。', options: [
      o('用储蓄过渡', '私人缓冲', { wealth: -12, mental: -4 }, .6),
      o('靠亲友与制度', '社会缓冲', { relations: -4, mental: -2 }, .4)
    ] },
    { title: 'Job loss', body: 'Whether a shock can be absorbed depends on savings, family and institutions.', options: [
      o('Live off savings', 'Private buffer', { wealth: -12, mental: -4 }, .6),
      o('Rely on family and the state', 'Social buffer', { relations: -4, mental: -2 }, .4)
    ] }),

  E('e_parentcare45', 45, 'K6', 'K6',
    { title: '父母的晚年', body: '照护责任通常落在最有时间的人身上，而这个人往往收入最低。', options: [
      o('承担照护', '时间换关系', { relations: 6, mental: -8, wealth: -6 }, .55),
      o('购买服务', '收入换时间', { wealth: -12, mental: 2 }, .45)
    ] },
    { title: 'Parents’ later years', body: 'Care falls on whoever has the most time — often the lowest earner.', options: [
      o('Provide care', 'Time for relationships', { relations: 6, mental: -8, wealth: -6 }, .55),
      o('Pay for care', 'Income for time', { wealth: -12, mental: 2 }, .45)
    ] }),

  E('e_chronic', 48, 'K2', 'K2',
    { title: '慢性病浮现', body: '童年的营养、青壮年的压力，在这里汇合成一个诊断。', options: [
      o('规范管理', '长期管理优于一次性治疗', { health: 6, wealth: -8 }, .65),
      o('拖延', '风险累积', { health: -12 }, .35)
    ] },
    { title: 'A chronic diagnosis', body: 'Childhood nutrition and adult stress converge into one diagnosis.', options: [
      o('Manage it properly', 'Long-term management beats one-off treatment', { health: 6, wealth: -8 }, .65),
      o('Delay', 'Risk accumulates', { health: -12 }, .35)
    ] },
    { when: (life) => !!life.flags.malnutrition || life.health < 55 }),

  E('e_checkup', 48, 'K5', 'K5',
    { title: '一次筛查', body: '筛查把疾病从「发现即晚期」变成「可治疗」。这是制度最便宜的投资之一。', options: [
      o('参加筛查', '早发现改变结局', { health: 8, wealth: -2 }, .8),
      o('不去', '无法知道的风险', { health: -4 }, .2)
    ] },
    { title: 'A screening', body: 'Screening turns “too late” into “treatable” — one of the cheapest policy investments.', options: [
      o('Get screened', 'Early detection changes the outcome', { health: 8, wealth: -2 }, .8),
      o('Skip it', 'An unknown risk', { health: -4 }, .2)
    ] },
    { when: (life) => life.policy.healthcare || life.country.uhc > 75 }),

  // ---------- 52–75 岁：转折与收束 ----------
  E('e_midlife', 52, 'K2', 'K2',
    { title: '身体开始记账', body: '前面的选择开始以健康的形式回归。慢性病的概率随年龄非线性上升。', options: [
      o('调整生活方式', '健康管理', { health: 8, mental: 4, wealth: -4 }, .6),
      o('维持现状', '风险累积', { health: -8 }, .4)
    ] },
    { title: 'The body keeps score', body: 'Earlier choices return as health. Risk rises non-linearly with age.', options: [
      o('Change lifestyle', 'Health management', { health: 8, mental: 4, wealth: -4 }, .6),
      o('Carry on', 'Risk accumulation', { health: -8 }, .4)
    ] }),

  E('e_careerchange', 52, 'K7', 'K7',
    { title: '中途转行', body: '沉没成本不是理由，但也不是幻觉——经验确实有市场价值。', options: [
      o('转行', '重置职业曲线', { wealth: -10, mental: 8, edu: 2 }, .5),
      o('坚持', '积累专业溢价', { wealth: 8, status: 5, mental: -4 }, .5)
    ] },
    { title: 'A mid-career change', body: 'Sunk cost is not a reason — but it is not an illusion either.', options: [
      o('Change fields', 'Reset the curve', { wealth: -10, mental: 8, edu: 2 }, .5),
      o('Stay', 'Accumulate a premium', { wealth: 8, status: 5, mental: -4 }, .5)
    ] }),

  E('e_parentcare', 55, 'K6', 'K6',
    { title: '照护年迈父母', body: '长寿社会把照护变成一道必答题。谁来承担，决定了另一段人生的质量。', options: [
      o('亲自照护', '家庭照护成本', { relations: 6, mental: -8, wealth: -6 }, .55),
      o('购买照护服务', '市场化照护', { wealth: -14, mental: 2 }, .45)
    ] },
    { title: 'Caring for ageing parents', body: 'Long-lived societies turn care into a required question.', options: [
      o('Provide care personally', 'Family care cost', { relations: 6, mental: -8, wealth: -6 }, .55),
      o('Pay for care', 'Market care', { wealth: -14, mental: 2 }, .45)
    ] }),

  E('e_community', 55, 'K8', 'K7',
    { title: '社区与孤独', body: '社会隔离对死亡风险的影响，接近吸烟。它是被低估的公共健康问题。', options: [
      o('参与社区', '社会连接延长寿命', { relations: 10, mental: 8, health: 3 }, .65),
      o('逐渐孤立', '风险被低估', { relations: -8, mental: -6, health: -4 }, .35)
    ] },
    { title: 'Community and loneliness', body: 'Social isolation affects mortality roughly like smoking — an underrated public health issue.', options: [
      o('Join the community', 'Connection extends life', { relations: 10, mental: 8, health: 3 }, .65),
      o('Become isolated', 'An underrated risk', { relations: -8, mental: -6, health: -4 }, .35)
    ] }),

  E('e_plan', 58, 'K6', 'K6',
    { title: '退休规划', body: '预期寿命越长，养老金缺口越大。个人储蓄与国家制度在此相遇。', options: [
      o('增加储蓄', '自我保险', { wealth: 10, mental: -3 }, .6),
      o('依赖公共制度', '制度替代储蓄', { mental: 5, wealth: -2 }, .4)
    ] },
    { title: 'Retirement planning', body: 'The longer we live, the larger the pension gap. Savings and public systems meet here.', options: [
      o('Save more', 'Self-insurance', { wealth: 10, mental: -3 }, .6),
      o('Rely on public systems', 'Institutions substitute for savings', { mental: 5, wealth: -2 }, .4)
    ] }),

  E('e_decline', 58, 'K2', 'K2',
    { title: '第一次明显衰退', body: '体能下降不是疾病，但它是未来风险的提前通知。', options: [
      o('主动锻炼与复查', '延缓功能衰退', { health: 7, wealth: -4 }, .65),
      o('忽视信号', '风险加速', { health: -8 }, .35)
    ] },
    { title: 'The first clear decline', body: 'Lower fitness is not a disease, but it is an early notice of future risk.', options: [
      o('Exercise and follow-up', 'Delay functional decline', { health: 7, wealth: -4 }, .65),
      o('Ignore the signal', 'Risk accelerates', { health: -8 }, .35)
    ] }),

  E('e_care', 62, 'K6', 'K6',
    { title: '照护父母', body: '长寿社会把照护变成一道必答题。谁来承担，决定了另一段人生的质量。', options: [
      o('亲自照护', '家庭照护成本', { relations: 6, mental: -8, wealth: -6 }, .55),
      o('购买照护服务', '市场化照护', { wealth: -14, mental: 2 }, .45)
    ] },
    { title: 'Caregiving', body: 'Long-lived societies turn care into a required question.', options: [
      o('Provide care personally', 'Family care cost', { relations: 6, mental: -8, wealth: -6 }, .55),
      o('Pay for care', 'Market care', { wealth: -14, mental: 2 }, .45)
    ] }),

  E('e_volunteer', 62, 'K8', 'K8',
    { title: '被需要', body: '退休后的社会角色，是心理健康的重要来源。它不体现在收入里。', options: [
      o('参与志愿工作', '角色与意义', { mental: 10, relations: 8 }, .7),
      o('退出公共生活', '角色丧失', { mental: -8, relations: -6 }, .3)
    ] },
    { title: 'Being needed', body: 'A social role after retirement matters for mental health — and never shows up in income.', options: [
      o('Volunteer', 'Role and meaning', { mental: 10, relations: 8 }, .7),
      o('Withdraw', 'Loss of role', { mental: -8, relations: -6 }, .3)
    ] }),

  E('e_pension', 65, 'K6', 'K6',
    { title: '养老金', body: '养老金覆盖率决定了「退休」是休息还是贫困的开始。', options: [
      o('依赖养老金', '公共养老金', { wealth: 4, mental: 4 }, .7),
      o('继续工作', '延迟退休', { wealth: 10, health: -5 }, .3)
    ] },
    { title: 'Pension', body: 'Pension coverage decides whether retirement is rest or the start of poverty.', options: [
      o('Live on pension', 'Public pension', { wealth: 4, mental: 4 }, .7),
      o('Keep working', 'Delayed retirement', { wealth: 10, health: -5 }, .3)
    ] }),

  E('e_retire', 68, 'K6', 'K6',
    { title: '退休', body: '制度决定你能不能停下来。这不完全是个人选择。', options: [
      o('正式退休', '休闲时间增加', { mental: 6, health: 3, wealth: -3 }, .7),
      o('返聘或兼职', '收入与角色延续', { wealth: 8, status: 3, health: -3 }, .3)
    ] },
    { title: 'Retirement', body: 'Institutions decide whether you can stop. It is not an individual choice alone.', options: [
      o('Retire formally', 'More leisure', { mental: 6, health: 3, wealth: -3 }, .7),
      o('Work part-time', 'Income and role continue', { wealth: 8, status: 3, health: -3 }, .3)
    ] }),

  E('e_grandchild', 68, 'K3', 'K3',
    { title: '孙辈', body: '你积累的教育与资源，会再次成为别人的起跑线。', options: [
      o('投入教育与陪伴', '第三次代际传递', { wealth: -8, relations: 10, mental: 6 }, .6),
      o('保持距离', '保留自己的时间', { mental: 4, wealth: 2 }, .4)
    ] },
    { title: 'Grandchildren', body: 'The education and resources you accumulated become someone else’s starting line.', options: [
      o('Invest in education and time', 'A third round of transmission', { wealth: -8, relations: 10, mental: 6 }, .6),
      o('Keep distance', 'Keep your own time', { mental: 4, wealth: 2 }, .4)
    ] }),

  E('e_mobility', 72, 'K5', 'K2',
    { title: '行动能力', body: '无障碍环境与照护服务，决定了「老化」是衰退还是继续生活。', options: [
      o('改造居所与辅助器具', '环境补偿功能', { health: 6, wealth: -6 }, .7),
      o('不作调整', '风险逐步上升', { health: -7 }, .3)
    ] },
    { title: 'Mobility', body: 'Accessible environments decide whether ageing is decline or continued life.', options: [
      o('Adapt the home', 'Environment compensates for function', { health: 6, wealth: -6 }, .7),
      o('No adjustment', 'Risk rises', { health: -7 }, .3)
    ] }),

  E('e_isolation', 72, 'K8', 'K8',
    { title: '独居', body: '独居本身不是问题，缺少社会连接才是。差异来自你早年建立的关系存量。', options: [
      o('保持定期联系', '关系存量发挥作用', { mental: 6, relations: 6 }, .65),
      o('切断联系', '孤立加速衰退', { mental: -8, health: -5 }, .35)
    ] },
    { title: 'Living alone', body: 'Living alone is not the problem; lack of connection is. The difference is your early relationship stock.', options: [
      o('Keep regular contact', 'Relationship stock pays off', { mental: 6, relations: 6 }, .65),
      o('Cut contact', 'Isolation accelerates decline', { mental: -8, health: -5 }, .35)
    ] }),

  E('e_last', 76, 'K8', 'K8',
    { title: '回望', body: '你活过的年份本身已是少数人的运气。幸存者偏差让我们误以为那是常态。', options: [
      o('和解', '主观幸福感', { mental: 8, relations: 4 }, .7),
      o('遗憾', '反事实思维', { mental: -6 }, .3)
    ] },
    { title: 'Looking back', body: 'The years you lived are themselves luck. Survivorship bias makes them feel normal.', options: [
      o('Make peace', 'Subjective wellbeing', { mental: 8, relations: 4 }, .7),
      o('Regret', 'Counterfactual thinking', { mental: -6 }, .3)
    ] }),

  E('e_legacy', 76, 'K3', 'K3',
    { title: '留下什么', body: '遗产不只是钱：教育、关系与习惯，都会继续在别人身上运行。', options: [
      o('支持晚辈教育', '人力资本的延续', { wealth: -8, edu: 2, relations: 6 }, .6),
      o('保全资产', '财富的延续', { wealth: 6, relations: -2 }, .4)
    ] },
    { title: 'What remains', body: 'A legacy is not only money: education, relationships and habits keep running in others.', options: [
      o('Support a younger person’s education', 'Human capital continues', { wealth: -8, edu: 2, relations: 6 }, .6),
      o('Preserve assets', 'Wealth continues', { wealth: 6, relations: -2 }, .4)
    ] }),

  E('e_final', 84, 'K8', 'K8',
    { title: '最后一次复盘', body: '如果重来一次，你还是会做同样的选择吗？答案取决于你如何理解概率。', options: [
      o('接受随机性', '理解概率而非结果', { mental: 8 }, .7),
      o('改写故事', '事后叙事偏差', { mental: -4 }, .3)
    ] },
    { title: 'One last debrief', body: 'Would you make the same choices again? The answer depends on how you understand probability.', options: [
      o('Accept randomness', 'Understand probabilities, not outcomes', { mental: 8 }, .7),
      o('Rewrite the story', 'Narrative bias after the fact', { mental: -4 }, .3)
    ] }),

  // ---------- 补充事件：填齐中间年龄点 ----------
  E('e_play', 8, 'K2', 'K2',
    { title: '自由玩耍', body: '游戏不是浪费时间：它训练计划、协作与情绪调节。', options: [
      o('有安全的玩耍空间', '早期执行功能发展', { mental: 5, relations: 4, health: 3 }, .65),
      o('没有安全空间', '压力与活动受限', { mental: -5, health: -3 }, .35)
    ] },
    { title: 'Free play', body: 'Play is not wasted time: it trains planning, cooperation and emotion regulation.', options: [
      o('Safe space to play', 'Early executive function', { mental: 5, relations: 4, health: 3 }, .65),
      o('No safe space', 'Stress and restricted activity', { mental: -5, health: -3 }, .35)
    ] }),

  E('e_library', 11, 'K3', 'K3',
    { title: '图书馆', body: '公共文化设施把知识变成免费品。它的存在本身就是一种政策选择。', options: [
      o('经常去图书馆', '公共知识基础设施', { edu: 2, mental: 3 }, .7),
      o('没有图书馆', '学习资源依赖家庭', { edu: -1 }, .3)
    ] },
    { title: 'The library', body: 'Public cultural infrastructure makes knowledge free. Its existence is a policy choice.', options: [
      o('Visit often', 'Public knowledge infrastructure', { edu: 2, mental: 3 }, .7),
      o('No library nearby', 'Learning depends on family', { edu: -1 }, .3)
    ] }),

  E('e_identity', 14, 'K8', 'K7',
    { title: '我是谁', body: '身份不是选出来的，而是环境与选择共同塑造的。你开始意识到这一点。', options: [
      o('探索不同可能', '身份探索提升适应力', { mental: 6, edu: 1 }, .6),
      o('接受既定角色', '确定性更高，弹性更低', { relations: 5, mental: -3 }, .4)
    ] },
    { title: 'Who am I', body: 'Identity is shaped by environment and choice. You start to notice it.', options: [
      o('Explore possibilities', 'Exploration builds adaptability', { mental: 6, edu: 1 }, .6),
      o('Accept the given role', 'More certainty, less flexibility', { relations: 5, mental: -3 }, .4)
    ] }),

  E('e_vocation', 17, 'K3', 'K3',
    { title: '职业指导', body: '信息不对称让你很难知道哪些行业会增长。指导质量决定了你选择的质量。', options: [
      o('获得可靠信息', '降低信息不对称', { edu: 1, status: 4 }, .65),
      o('凭印象选择', '信息噪声', { edu: -1, status: -2 }, .35)
    ] },
    { title: 'Career guidance', body: 'Information asymmetry hides which sectors will grow. Guidance changes choice quality.', options: [
      o('Get reliable information', 'Reduce asymmetry', { edu: 1, status: 4 }, .65),
      o('Go by intuition', 'Information noise', { edu: -1, status: -2 }, .35)
    ] }),

  E('e_independent', 20, 'K6', 'K6',
    { title: '独立生活', body: '离开家庭后，福利制度是否覆盖年轻人，决定了这段过渡有多危险。', options: [
      o('有住房与医疗支持', '制度降低过渡风险', { mental: 5, wealth: 3 }, .65),
      o('完全靠自己', '风险自担', { mental: -5, health: -3 }, .35)
    ] },
    { title: 'Living independently', body: 'Whether welfare covers young adults decides how dangerous this transition is.', options: [
      o('Housing and health support', 'Institutions lower transition risk', { mental: 5, wealth: 3 }, .65),
      o('Entirely on your own', 'Risk falls on you', { mental: -5, health: -3 }, .35)
    ] }),

  E('e_roommate', 23, 'K4', 'K4',
    { title: '城市与合租', body: '房租占收入的比例，决定了你能不能在城市里积累资产。', options: [
      o('合租省钱', '牺牲隐私换积累', { wealth: 6, mental: -3 }, .6),
      o('独住', '隐私提升，积累变慢', { mental: 6, wealth: -4 }, .4)
    ] },
    { title: 'City and roommates', body: 'Rent as a share of income decides whether you can accumulate assets in a city.', options: [
      o('Share a flat', 'Trade privacy for savings', { wealth: 6, mental: -3 }, .6),
      o('Live alone', 'More privacy, slower accumulation', { mental: 6, wealth: -4 }, .4)
    ] }),

  E('e_mentor', 26, 'K8', 'K7',
    { title: '一位前辈', body: '你说服自己「找到导师就能成功」，却忽略了能被你找到的导师本身就不是随机样本。', options: [
      o('真诚请教', '反馈比故事更有用', { edu: 2, status: 5 }, .6),
      o('模仿表面', '成功叙事偏差', { status: -2, mental: -3 }, .4)
    ] },
    { title: 'A mentor', body: 'You believe finding a mentor means success — ignoring that mentors you can reach are not a random sample.', options: [
      o('Ask honest questions', 'Feedback beats stories', { edu: 2, status: 5 }, .6),
      o('Copy the surface', 'Success narrative bias', { status: -2, mental: -3 }, .4)
    ] }),

  E('e_contract', 28, 'K6', 'K6',
    { title: '一份合同', body: '劳动法保护的是「被归类为雇员」的人。分类本身就是一种制度安排。', options: [
      o('争取正式合同', '保障与稳定', { wealth: 4, status: 5, mental: 3 }, .7),
      o('接受灵活用工', '自由但无保障', { wealth: 6, mental: -4 }, .3)
    ] },
    { title: 'A contract', body: 'Labour law protects those classified as employees. Classification is itself institutional.', options: [
      o('Push for a formal contract', 'Protection and stability', { wealth: 4, status: 5, mental: 3 }, .7),
      o('Accept flexible work', 'Freedom without protection', { wealth: 6, mental: -4 }, .3)
    ] }),

  E('e_familybiz', 31, 'K3', 'K3',
    { title: '家族生意', body: '家族资源能启动事业，也可能限制职业选择。它是资本，也是约束。', options: [
      o('加入家族生意', '现成资本与客户', { wealth: 12, status: 6, edu: -1 }, .6),
      o('独立发展', '自主性更高', { wealth: 2, mental: 6, edu: 1 }, .4)
    ] },
    { title: 'The family business', body: 'Family resources can start a business and limit a career. Capital and constraint at once.', options: [
      o('Join the family business', 'Ready capital and clients', { wealth: 12, status: 6, edu: -1 }, .6),
      o('Go independent', 'More autonomy', { wealth: 2, mental: 6, edu: 1 }, .4)
    ] }),

  E('e_credit', 35, 'K4', 'K4',
    { title: '第一次贷款', body: '信贷可得性放大了两极：能借到的人获得杠杆，借不到的人被排除。', options: [
      o('获得低息贷款', '杠杆扩大机会', { wealth: 12, status: 4 }, .6),
      o('被信贷排除', '机会受限', { wealth: -6, mental: -4 }, .4)
    ] },
    { title: 'The first loan', body: 'Access to credit amplifies both poles: leverage for some, exclusion for others.', options: [
      o('Get a low-interest loan', 'Leverage expands opportunity', { wealth: 12, status: 4 }, .6),
      o('Excluded from credit', 'Opportunity constrained', { wealth: -6, mental: -4 }, .4)
    ] }),

  E('e_cycle', 40, 'K7', 'K7',
    { title: '行业周期', body: '你以为是能力的问题，其实是周期的问题。个人无法控制系统性风险。', options: [
      o('逆周期学习', '为下一轮做准备', { edu: 2, wealth: -4, mental: -2 }, .55),
      o('顺周期加杠杆', '繁荣时扩张', { wealth: 14, mental: 4 }, .45)
    ] },
    { title: 'The cycle', body: 'You think it is your ability; it is the cycle. No one controls systemic risk.', options: [
      o('Learn against the cycle', 'Prepare for the next one', { edu: 2, wealth: -4, mental: -2 }, .55),
      o('Leverage with the cycle', 'Expand in the boom', { wealth: 14, mental: 4 }, .45)
    ] }),

  E('e_insurance', 43, 'K6', 'K6',
    { title: '健康保险', body: '商业保险覆盖范围有限，公共保险才是风险池。你的选择取决于制度留出的空间。', options: [
      o('购买补充保险', '降低尾部风险', { wealth: -6, health: 5, mental: 4 }, .65),
      o('依赖公共体系', '风险共担', { mental: 2, wealth: -2 }, .35)
    ] },
    { title: 'Health insurance', body: 'Private cover is narrow; public insurance is the real risk pool.', options: [
      o('Buy supplementary cover', 'Reduce tail risk', { wealth: -6, health: 5, mental: 4 }, .65),
      o('Rely on the public system', 'Risk pooling', { mental: 2, wealth: -2 }, .35)
    ] }),

  E('e_childedu', 46, 'K3', 'K3',
    { title: '子女的教育选择', body: '你终于成为决定别人起跑线的人。你清楚这有多大影响，却仍然只能改变概率。', options: [
      o('投入教育资源', '代际投资', { wealth: -12, edu: 2, relations: 5 }, .65),
      o('尊重其自主', '减少控制', { mental: 5, relations: 4 }, .35)
    ] },
    { title: 'A child’s education', body: 'You now decide someone else’s starting line — knowing it shifts odds, not outcomes.', options: [
      o('Invest in education', 'Intergenerational investment', { wealth: -12, edu: 2, relations: 5 }, .65),
      o('Respect autonomy', 'Less control', { mental: 5, relations: 4 }, .35)
    ] }),

  E('e_separation', 50, 'K7', 'K7',
    { title: '关系结束', body: '沉没成本谬误在关系里同样成立。离开不是失败，但也不是免费的。', options: [
      o('结束关系', '短期痛苦，长期可能更好', { mental: -8, relations: -6, wealth: -6 }, .5),
      o('继续维持', '稳定但有代价', { mental: -4, relations: 3 }, .5)
    ] },
    { title: 'A relationship ends', body: 'Sunk-cost reasoning applies here too. Leaving is not failure, but it is not free.', options: [
      o('End it', 'Short-term pain, possible long-term gain', { mental: -8, relations: -6, wealth: -6 }, .5),
      o('Stay', 'Stability at a cost', { mental: -4, relations: 3 }, .5)
    ] }),

  E('e_upskill', 56, 'K3', 'K3',
    { title: '技能更新', body: '技术变化让经验贬值。继续教育是否与工作脱钩，决定了更新是否值得。', options: [
      o('重新学习', '人力资本再投资', { wealth: -8, edu: 2, status: 4 }, .6),
      o('依靠经验', '短期稳定', { wealth: 5, status: -2 }, .4)
    ] },
    { title: 'Upskilling', body: 'Technology devalues experience. Whether education connects to work decides if it pays.', options: [
      o('Learn again', 'Reinvest in human capital', { wealth: -8, edu: 2, status: 4 }, .6),
      o('Rely on experience', 'Short-term stability', { wealth: 5, status: -2 }, .4)
    ] }),

  E('e_meds', 60, 'K5', 'K2',
    { title: '长期用药', body: '能否负担长期药物，把同一种慢性病变成两种完全不同的晚年。', options: [
      o('规范用药', '疾病管理', { health: 7, wealth: -8 }, .7),
      o('断续用药', '风险反弹', { health: -9 }, .3)
    ] },
    { title: 'Long-term medication', body: 'Affordability turns one chronic illness into two different old ages.', options: [
      o('Take it consistently', 'Disease management', { health: 7, wealth: -8 }, .7),
      o('Skip doses', 'Risk rebounds', { health: -9 }, .3)
    ] }),

  E('e_tax', 66, 'K6', 'K6',
    { title: '退休后的账本', body: '税收与福利制度决定你保留多少劳动成果。这不是市场结果，而是制度结果。', options: [
      o('规划税务', '制度内的优化', { wealth: 6, mental: -2 }, .6),
      o('顺其自然', '接受制度分配', { wealth: 2, mental: 3 }, .4)
    ] },
    { title: 'The post-retirement ledger', body: 'Tax and welfare decide how much of your work you keep. Institutional, not market, outcome.', options: [
      o('Plan taxes', 'Optimise within the system', { wealth: 6, mental: -2 }, .6),
      o('Let it be', 'Accept the allocation', { wealth: 2, mental: 3 }, .4)
    ] }),

  E('e_falls', 70, 'K5', 'K2',
    { title: '一次跌倒', body: '跌倒后的恢复速度，取决于急救、康复与居家改造——都是制度可及性问题。', options: [
      o('及时康复', '恢复功能', { health: 6, wealth: -6 }, .7),
      o('卧床休养', '功能下降', { health: -10, mental: -5 }, .3)
    ] },
    { title: 'A fall', body: 'Recovery depends on emergency care, rehab and home adaptation — all institutional access.', options: [
      o('Get rehab early', 'Restore function', { health: 6, wealth: -6 }, .7),
      o('Stay in bed', 'Function declines', { health: -10, mental: -5 }, .3)
    ] }),

  E('e_caregiver', 74, 'K6', 'K6',
    { title: '被照护', body: '长期护理保险是否存在，决定了你家人的负担有多大。', options: [
      o('有长期护理保险', '风险社会化', { wealth: 2, mental: 5 }, .7),
      o('家人承担', '负担转移给家庭', { relations: -5, mental: -6 }, .3)
    ] },
    { title: 'Being cared for', body: 'Long-term care insurance decides how heavy the burden on your family becomes.', options: [
      o('Have long-term care cover', 'Risk is socialised', { wealth: 2, mental: 5 }, .7),
      o('Family carries it', 'Burden shifts to relatives', { relations: -5, mental: -6 }, .3)
    ] }),

  E('e_will', 80, 'K8', 'K8',
    { title: '告别', body: '你终于能把人生当作一个整体来看。它既不典型，也不失败——它只是一个样本。', options: [
      o('写下自己的故事', '叙事带来意义', { mental: 8, relations: 3 }, .7),
      o('保持沉默', '拒绝总结', { mental: -3 }, .3)
    ] },
    { title: 'Farewell', body: 'You can finally see your life as a whole. Neither typical nor failed — just one sample.', options: [
      o('Write your story', 'Narrative brings meaning', { mental: 8, relations: 3 }, .7),
      o('Stay silent', 'Refuse to summarise', { mental: -3 }, .3)
    ] }),

  // ---------- 第二批补充：100 张事件卡 ----------
  E('e_infancy', 1, 'K2', 'K2',
    { title: '第一年', body: '婴儿死亡率在不同国家相差数十倍。你是否活过第一年，主要取决于出生地的卫生条件。', options: [
      o('得到基本医疗与照护', '公共卫生降低早期死亡', { health: 8, relations: 4 }, .8, { vaccinated: true }),
      o('缺乏医疗', '风险由家庭承担', { health: -10, relations: -3 }, .2)
    ] },
    { title: 'The first year', body: 'Infant mortality varies by orders of magnitude. Surviving year one depends largely on where you were born.', options: [
      o('Basic care and medical access', 'Public health lowers early death', { health: 8, relations: 4 }, .8, { vaccinated: true }),
      o('Little medical access', 'Risk falls on the family', { health: -10, relations: -3 }, .2)
    ] }),

  E('e_toddler', 2, 'K3', 'K3',
    { title: '学步与语言', body: '早期刺激影响神经发育。这种影响很长久，也很不均匀。', options: [
      o('丰富的互动环境', '早期发展投资', { edu: 1, mental: 4, health: 3 }, .65),
      o('缺乏互动', '隐性发展差距', { edu: -1, mental: -4 }, .35)
    ] },
    { title: 'Walking and words', body: 'Early stimulation shapes development — lastingly and unequally.', options: [
      o('A rich interactive environment', 'Early investment', { edu: 1, mental: 4, health: 3 }, .65),
      o('Little interaction', 'An invisible gap', { edu: -1, mental: -4 }, .35)
    ] }),

  E('e_puberty', 13, 'K5', 'K2',
    { title: '青春期', body: '营养、卫生与健康教育在这一阶段汇合，决定你以什么状态进入成年。', options: [
      o('获得健康教育与支持', '预防优于治疗', { health: 6, mental: 5 }, .65),
      o('信息匮乏', '风险行为上升', { health: -6, mental: -4 }, .35)
    ] },
    { title: 'Puberty', body: 'Nutrition, sanitation and health education converge here and shape your entry into adulthood.', options: [
      o('Health education and support', 'Prevention beats treatment', { health: 6, mental: 5 }, .65),
      o('Little information', 'Risk behaviour rises', { health: -6, mental: -4 }, .35)
    ] }),

  E('e_civic', 19, 'K6', 'K6',
    { title: '公共生活', body: '你能参与哪些公共事务，决定了你的声音是否被制度听见。', options: [
      o('参与社区与公共讨论', '社会信任积累', { relations: 5, status: 4, mental: 3 }, .65),
      o('置身事外', '连接减少', { relations: -3, status: -2 }, .35)
    ] },
    { title: 'Public life', body: 'Which public issues you can join decides whether your voice is heard.', options: [
      o('Join community and debate', 'Social trust accumulates', { relations: 5, status: 4, mental: 3 }, .65),
      o('Stay outside', 'Fewer connections', { relations: -3, status: -2 }, .35)
    ] }),

  E('e_firstjob2', 22, 'K4', 'K4',
    { title: '正式岗位', body: '第一份正式工作的起薪会跟随你很多年，这就是「初始条件」的粘性。', options: [
      o('接受较低起薪的平台', '长期曲线更陡', { wealth: 3, edu: 2, status: 5 }, .6),
      o('选择高起薪的短工', '当下收入更高', { wealth: 10, edu: -1 }, .4)
    ] },
    { title: 'A formal job', body: 'Starting pay follows you for years — the stickiness of initial conditions.', options: [
      o('Take a lower-paying platform', 'A steeper long-run curve', { wealth: 3, edu: 2, status: 5 }, .6),
      o('Take higher-paying short work', 'More income now', { wealth: 10, edu: -1 }, .4)
    ] }),

  E('e_city', 25, 'K4', 'K4',
    { title: '选城市', body: '同样的技能在不同城市的价格不同。你在哪里工作，是收入分配的一部分。', options: [
      o('去高机会城市', '更高工资与更高成本', { wealth: 10, status: 5, relations: -4 }, .6),
      o('留在家乡', '低成本与强关系', { wealth: 3, relations: 8, mental: 4 }, .4)
    ] },
    { title: 'Choosing a city', body: 'The same skills have different prices in different cities. Location is part of income distribution.', options: [
      o('Move to a high-opportunity city', 'Higher pay, higher cost', { wealth: 10, status: 5, relations: -4 }, .6),
      o('Stay home', 'Lower cost, stronger ties', { wealth: 3, relations: 8, mental: 4 }, .4)
    ] }),

  E('e_training', 32, 'K3', 'K3',
    { title: '在职培训', body: '企业是否愿意培训你，取决于它能否留住你——这又取决于劳动制度。', options: [
      o('参加系统培训', '技能更新', { edu: 2, status: 5, wealth: -3 }, .65),
      o('靠自学', '成本低但缺反馈', { edu: 1, mental: -2 }, .35)
    ] },
    { title: 'On-the-job training', body: 'Whether a firm trains you depends on whether it can keep you — an institutional question.', options: [
      o('Join a structured programme', 'Skill renewal', { edu: 2, status: 5, wealth: -3 }, .65),
      o('Self-study', 'Cheap but no feedback', { edu: 1, mental: -2 }, .35)
    ] }),

  E('e_parentshealth', 37, 'K6', 'K6',
    { title: '父母的身体', body: '父母的医保与养老安排，决定了他们会成为你的责任还是你的负担。', options: [
      o('制度保障充分', '压力较小', { mental: 4, wealth: -2 }, .7),
      o('主要靠你', '双重压力', { wealth: -8, mental: -6 }, .3)
    ] },
    { title: 'Parents’ health', body: 'Their pensions and health cover decide whether parents become a responsibility or a burden.', options: [
      o('Strong institutional cover', 'Less pressure', { mental: 4, wealth: -2 }, .7),
      o('Mostly on you', 'Double pressure', { wealth: -8, mental: -6 }, .3)
    ] }),

  E('e_debt', 39, 'K4', 'K4',
    { title: '债务', body: '同样的负债在不同收入波动下意味着完全不同的风险。', options: [
      o('保持低负债', '抗风险能力强', { mental: 4, wealth: -3 }, .65),
      o('加杠杆', '上行时放大收益', { wealth: 12, mental: -6 }, .35)
    ] },
    { title: 'Debt', body: 'The same debt means very different risk under different income volatility.', options: [
      o('Keep debt low', 'Resilience', { mental: 4, wealth: -3 }, .65),
      o('Leverage up', 'Magnifies gains on the way up', { wealth: 12, mental: -6 }, .35)
    ] }),

  E('e_bias', 42, 'K8', 'K7',
    { title: '看不见的偏见', body: '你以为能力决定晋升，但样本里看不到那些被筛掉的人。', options: [
      o('寻找透明反馈', '减少信息偏差', { status: 5, mental: -3 }, .6),
      o('接受既定评价', '偏差未被纠正', { status: -3, mental: -4 }, .4)
    ] },
    { title: 'Invisible bias', body: 'You think ability decides promotion, but the sample hides those filtered out.', options: [
      o('Seek transparent feedback', 'Reduce information bias', { status: 5, mental: -3 }, .6),
      o('Accept the verdict', 'Bias stays uncorrected', { status: -3, mental: -4 }, .4)
    ] }),

  E('e_break', 44, 'K7', 'K7',
    { title: '职业中断', body: '照顾家庭、疾病或失业造成的中断，会长久影响收入曲线。', options: [
      o('逐步回归', '保持技能连接', { wealth: -6, status: 3, edu: 1 }, .6),
      o('彻底退出', '长期收入损失', { wealth: -10, status: -5 }, .4)
    ] },
    { title: 'A career break', body: 'Care, illness or job loss creates a break that follows the income curve for years.', options: [
      o('Return gradually', 'Keep skills connected', { wealth: -6, status: 3, edu: 1 }, .6),
      o('Exit fully', 'Long-run income loss', { wealth: -10, status: -5 }, .4)
    ] }),

  E('e_prevention', 47, 'K5', 'K2',
    { title: '预防的回报', body: '预防医学的收益是「没发生的事」，因此总被低估。', options: [
      o('坚持体检与运动', '风险提前发现', { health: 7, wealth: -4 }, .7),
      o('依赖运气', '风险延后爆发', { health: -7 }, .3)
    ] },
    { title: 'The return to prevention', body: 'The benefit of prevention is what did not happen — therefore always underestimated.', options: [
      o('Keep check-ups and exercise', 'Earlier detection', { health: 7, wealth: -4 }, .7),
      o('Rely on luck', 'Risk surfaces later', { health: -7 }, .3)
    ] }),

  E('e_trust', 49, 'K8', 'K7',
    { title: '邻里信任', body: '一个社区的信任水平，决定了坏运气来临时有多少人愿意伸手。', options: [
      o('参与互助', '社会资本兑现', { relations: 8, mental: 4 }, .65),
      o('保持距离', '孤立累积', { relations: -5, mental: -3 }, .35)
    ] },
    { title: 'Neighbourhood trust', body: 'Trust decides how many hands reach out when luck turns bad.', options: [
      o('Join mutual aid', 'Social capital pays off', { relations: 8, mental: 4 }, .65),
      o('Keep distance', 'Isolation accumulates', { relations: -5, mental: -3 }, .35)
    ] }),

  E('e_mentor2', 51, 'K3', 'K3',
    { title: '带一个新人', body: '知识只有传递出去才成为社会资本。教学也反过来巩固自己的理解。', options: [
      o('认真指导', '双向学习', { status: 5, mental: 5, edu: 1 }, .65),
      o('不愿分享', '知识留在个人', { status: -2 }, .35)
    ] },
    { title: 'Mentor someone', body: 'Knowledge becomes social capital only when transmitted. Teaching also deepens your own understanding.', options: [
      o('Teach carefully', 'Two-way learning', { status: 5, mental: 5, edu: 1 }, .65),
      o('Keep it to yourself', 'Knowledge stays individual', { status: -2 }, .35)
    ] }),

  E('e_ltc', 53, 'K6', 'K6',
    { title: '长期照护规划', body: '寿命越长，失能期越可能变长。制度与个人储蓄谁兜底，差别很大。', options: [
      o('购买照护保障', '转移尾部风险', { wealth: -8, mental: 4 }, .65),
      o('依靠家人', '风险留在家庭', { relations: -4, mental: -5 }, .35)
    ] },
    { title: 'Long-term care planning', body: 'Longer lives mean more years with disability. Who pays — institutions or family — matters.', options: [
      o('Buy care cover', 'Transfer tail risk', { wealth: -8, mental: 4 }, .65),
      o('Rely on family', 'Risk stays in the household', { relations: -4, mental: -5 }, .35)
    ] }),

  E('e_leisure', 54, 'K7', 'K7',
    { title: '时间的价值', body: '收入提高后，时间的边际价值也在变。你开始重新分配它。', options: [
      o('减少工时', '用收入换时间', { wealth: -6, mental: 9, health: 4 }, .6),
      o('继续高强度', '收入优先', { wealth: 10, health: -6, mental: -5 }, .4)
    ] },
    { title: 'The value of time', body: 'As income rises, the marginal value of time changes. You start reallocating it.', options: [
      o('Work fewer hours', 'Trade income for time', { wealth: -6, mental: 9, health: 4 }, .6),
      o('Keep the pace', 'Income first', { wealth: 10, health: -6, mental: -5 }, .4)
    ] }),

  E('e_earlyretire', 57, 'K6', 'K6',
    { title: '提前退休的可能', body: '能否提前停下来，取决于养老金制度而不是意志力。', options: [
      o('制度允许提前退休', '更多自由时间', { mental: 8, wealth: -3 }, .65),
      o('必须继续工作', '角色延续', { wealth: 8, health: -4 }, .35)
    ] },
    { title: 'The possibility of early retirement', body: 'Whether you can stop early depends on pensions, not willpower.', options: [
      o('The system allows it', 'More free time', { mental: 8, wealth: -3 }, .65),
      o('Must keep working', 'Role continues', { wealth: 8, health: -4 }, .35)
    ] }),

  E('e_grandcare', 59, 'K6', 'K6',
    { title: '隔代照护', body: '托育缺口把祖辈变成免费劳动力。这既是家庭选择，也是政策结果。', options: [
      o('承担照护', '代际紧密，负担也重', { relations: 8, mental: -6 }, .6),
      o('拒绝', '保有自主时间', { mental: 6, relations: -4 }, .4)
    ] },
    { title: 'Grandparent care', body: 'A childcare gap turns grandparents into unpaid labour — family choice and policy result at once.', options: [
      o('Provide care', 'Close ties, heavy burden', { relations: 8, mental: -6 }, .6),
      o('Decline', 'Keep autonomy', { mental: 6, relations: -4 }, .4)
    ] }),

  E('e_digitalold', 61, 'K4', 'K4',
    { title: '数字鸿沟', body: '公共服务搬到线上后，不会使用的人被系统性地排除在外。', options: [
      o('获得数字支持', '服务可及', { mental: 5, status: 4 }, .65),
      o('被系统排除', '办事成本上升', { mental: -6, wealth: -4 }, .35)
    ] },
    { title: 'The digital divide', body: 'When services move online, those who cannot use them are systematically excluded.', options: [
      o('Get digital support', 'Services remain reachable', { mental: 5, status: 4 }, .65),
      o('Excluded by the system', 'Costs rise', { mental: -6, wealth: -4 }, .35)
    ] }),

  E('e_volunteer2', 63, 'K8', 'K8',
    { title: '再次参与', body: '社会角色不因退休而消失，它只是换了形式。', options: [
      o('加入公益组织', '角色与连接', { mental: 8, relations: 8 }, .7),
      o('退出', '连接减少', { mental: -6, relations: -5 }, .3)
    ] },
    { title: 'Participate again', body: 'Social roles do not disappear at retirement; they change form.', options: [
      o('Join a civic group', 'Role and connection', { mental: 8, relations: 8 }, .7),
      o('Withdraw', 'Fewer connections', { mental: -6, relations: -5 }, .3)
    ] }),

  E('e_chronic2', 64, 'K2', 'K2',
    { title: '慢病管理', body: '多病共存是老龄常态。管理质量比疾病数量更能预测生活质量。', options: [
      o('规范管理', '维持功能', { health: 7, wealth: -5 }, .7),
      o('放任', '功能下降', { health: -9 }, .3)
    ] },
    { title: 'Managing chronic conditions', body: 'Multiple conditions are normal in old age. Management quality predicts quality of life more than the count.', options: [
      o('Manage them properly', 'Preserve function', { health: 7, wealth: -5 }, .7),
      o('Let them go', 'Function declines', { health: -9 }, .3)
    ] }),

  E('e_pensiongap', 67, 'K6', 'K6',
    { title: '养老金缺口', body: '预期寿命越长，缺口越大。这是精算问题，也是分配问题。', options: [
      o('有补充养老金', '风险被分摊', { wealth: 6, mental: 4 }, .65),
      o('完全自担', '不确定性上升', { wealth: -6, mental: -5 }, .35)
    ] },
    { title: 'The pension gap', body: 'The longer we live, the larger the gap — an actuarial and a distributional question.', options: [
      o('Have supplementary pension', 'Risk is shared', { wealth: 6, mental: 4 }, .65),
      o('Fully self-funded', 'Uncertainty rises', { wealth: -6, mental: -5 }, .35)
    ] }),

  E('e_rehab', 69, 'K5', 'K2',
    { title: '康复机会', body: '康复服务决定了「生病」是短暂事件还是长期状态。', options: [
      o('获得康复服务', '功能恢复', { health: 7, mental: 4 }, .7),
      o('缺乏服务', '长期失能', { health: -10, mental: -6 }, .3)
    ] },
    { title: 'Access to rehab', body: 'Rehab decides whether an illness is an episode or a permanent state.', options: [
      o('Get rehabilitation', 'Function returns', { health: 7, mental: 4 }, .7),
      o('No service', 'Long-term disability', { health: -10, mental: -6 }, .3)
    ] }),

  E('e_transport', 71, 'K6', 'K6',
    { title: '出行可及性', body: '无障碍交通决定你能不能继续参与公共生活，而不只是能不能走动。', options: [
      o('有无障碍交通', '继续参与', { relations: 6, mental: 6 }, .7),
      o('出行受限', '社会退缩', { relations: -6, mental: -5 }, .3)
    ] },
    { title: 'Transport access', body: 'Accessible transport decides whether you keep participating in public life.', options: [
      o('Accessible transport', 'Keep participating', { relations: 6, mental: 6 }, .7),
      o('Limited mobility', 'Social withdrawal', { relations: -6, mental: -5 }, .3)
    ] }),

  E('e_nutritionold', 73, 'K2', 'K2',
    { title: '老年营养', body: '营养不良在老年期常被误认为「正常衰老」，因而不被治疗。', options: [
      o('营养干预', '降低衰弱', { health: 7, wealth: -3 }, .7),
      o('忽视', '衰弱加速', { health: -8 }, .3)
    ] },
    { title: 'Nutrition in old age', body: 'Malnutrition is often mistaken for normal ageing, and therefore never treated.', options: [
      o('Nutritional support', 'Reduce frailty', { health: 7, wealth: -3 }, .7),
      o('Ignored', 'Frailty accelerates', { health: -8 }, .3)
    ] }),

  E('e_memory', 75, 'K8', 'K8',
    { title: '记忆', body: '你开始分不清哪些是真的发生过，哪些是后来讲给自己听的故事。', options: [
      o('记录与整理', '叙事整合', { mental: 6, relations: 3 }, .65),
      o('回避', '认知负荷上升', { mental: -5 }, .35)
    ] },
    { title: 'Memory', body: 'You begin to lose the line between what happened and the story you later told yourself.', options: [
      o('Write things down', 'Narrative integration', { mental: 6, relations: 3 }, .65),
      o('Avoid it', 'Cognitive load rises', { mental: -5 }, .35)
    ] }),

  E('e_hospice', 78, 'K5', 'K5',
    { title: '安宁疗护', body: '医疗能延长生命，也能决定最后一段生命的质量。这不是技术问题是制度问题。', options: [
      o('选择安宁疗护', '舒适优先', { mental: 8, health: 3, wealth: -5 }, .7),
      o('继续积极治疗', '延长生命', { health: -3, mental: -4, wealth: -8 }, .3)
    ] },
    { title: 'Palliative care', body: 'Medicine can extend life and decide its final quality. That is an institutional choice.', options: [
      o('Choose palliative care', 'Comfort first', { mental: 8, health: 3, wealth: -5 }, .7),
      o('Continue aggressive treatment', 'Extend life', { health: -3, mental: -4, wealth: -8 }, .3)
    ] }),

  E('e_legacy2', 82, 'K3', 'K3',
    { title: '最后的账本', body: '你留下的不是钱，而是一套别人会继续使用的规则。', options: [
      o('写下经验', '知识传递', { mental: 6, edu: 1, relations: 3 }, .7),
      o('什么都不说', '沉默也是选择', { mental: -3 }, .3)
    ] },
    { title: 'The final ledger', body: 'What you leave is not money but a set of rules others will keep using.', options: [
      o('Write it down', 'Knowledge transmission', { mental: 6, edu: 1, relations: 3 }, .7),
      o('Say nothing', 'Silence is a choice too', { mental: -3 }, .3)
    ] })
];

EVENTS.push(...EXTRA_EVENTS);

