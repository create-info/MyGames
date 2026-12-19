// Life Odds — 扩写事件池 extra2
// 主题：真实统计数据、教育回报、收入不平等、医疗可及性、社会保障、
// 概率推理、幸存者偏差、延迟后果。数值为教学用简化样本。

const o = (label, note, delta, p, flags) => ({ label, note, delta, p, flags });
const E = (id, age, rule, mechanism, zh, en, extra = {}) => ({ id, age, rule, mechanism, zh, en, ...extra });

export const EXTRA_EVENTS = [
  E('e_survival2', 1, 'K1', 'K2',
    { title: '存活的起点', body: '婴儿死亡率在不同国家相差数十倍。能否活过第一年，更多取决于出生地的公共卫生条件，而非父母的爱。', options: [
      o('基础医疗覆盖', '公共卫生降低早期死亡', { health: 10, relations: 3 }, .8),
      o('缺乏医疗', '风险由家庭独自承担', { health: -12, relations: -3 }, .2)
    ] },
    { title: 'The starting odds', body: 'Infant mortality varies by orders of magnitude. Surviving year one depends more on local public health than on parental love.', options: [
      o('Basic medical coverage', 'Public health lowers early death', { health: 10, relations: 3 }, .8),
      o('Little medical access', 'Risk falls on the family', { health: -12, relations: -3 }, .2)
    ] }),

  E('e_breastfeed2', 2, 'K2', 'K2',
    { title: '最初的营养', body: '母乳与洁净饮水把感染风险压低一大截。营养差距在会说话之前就已经写进身体。', options: [
      o('充足营养与洁净水', '降低腹泻与感染风险', { health: 9, edu: 1 }, .75, { nourished: true }),
      o('营养与卫生不足', '延迟后果伴随一生', { health: -11, edu: -1 }, .25, { malnutrition: true })
    ] },
    { title: 'The first nutrients', body: 'Breastfeeding and clean water cut infection risk sharply. Nutritional gaps are written into the body before speech.', options: [
      o('Adequate nutrition and clean water', 'Lowers diarrhoea and infection', { health: 9, edu: 1 }, .75, { nourished: true }),
      o('Poor nutrition and sanitation', 'A delayed consequence for life', { health: -11, edu: -1 }, .25, { malnutrition: true })
    ] }),

  E('e_sleep2', 4, 'K5', 'K2',
    { title: '睡眠与发育', body: '规律作息影响生长激素与注意力。这是最便宜却最被忽视的健康投资。', options: [
      o('规律作息', '改善生长与注意力', { health: 6, mental: 4 }, .7),
      o('长期睡眠不足', '影响情绪与发育', { health: -6, mental: -5 }, .3)
    ] },
    { title: 'Sleep and development', body: 'Regular routines affect growth hormone and attention — the cheapest and most overlooked health investment.', options: [
      o('A regular routine', 'Improves growth and attention', { health: 6, mental: 4 }, .7),
      o('Chronic sleep deprivation', 'Affects mood and development', { health: -6, mental: -5 }, .3)
    ] }),

  E('e_preschool2', 5, 'K3', 'K3',
    { title: '学前教育的回报', body: '高质量学前教育的长期回报率高于许多成人培训，但覆盖面高度不均。', options: [
      o('进入优质学前班', '早期人力资本投资', { edu: 3, mental: 3 }, .65),
      o('留在家庭', '错过高回报窗口', { edu: -1, relations: 3 }, .35)
    ] },
    { title: 'The return to preschool', body: 'High-quality preschool yields higher long-run returns than many adult programmes, yet access is uneven.', options: [
      o('Attend a good preschool', 'Early human-capital investment', { edu: 3, mental: 3 }, .65),
      o('Stay at home', 'Miss a high-return window', { edu: -1, relations: 3 }, .35)
    ] }),

  E('e_lead2', 6, 'K5', 'K2',
    { title: '看不见的暴露', body: '含铅汽油与老旧油漆曾让整代人的认知水平下降。环境风险从不平均分布。', options: [
      o('清洁的居住环境', '减少神经发育损害', { health: 5, edu: 2 }, .7),
      o('长期暴露于污染', '不可逆的认知损失', { health: -8, edu: -2 }, .3)
    ] },
    { title: 'The invisible exposure', body: 'Leaded petrol and old paint once lowered a whole generation’s cognition. Environmental risk is never evenly spread.', options: [
      o('A clean living environment', 'Reduces neurodevelopmental harm', { health: 5, edu: 2 }, .7),
      o('Chronic exposure', 'Irreversible cognitive loss', { health: -8, edu: -2 }, .3)
    ] }),

  E('e_classsize2', 7, 'K3', 'K3',
    { title: '班额', body: '一个班多十名学生，老师能给的个别反馈就少一截。资源差异被折算成学习结果。', options: [
      o('小班教学', '更多个别反馈', { edu: 2, mental: 2 }, .6),
      o('大班额', '反馈被稀释', { edu: -1, mental: -2 }, .4)
    ] },
    { title: 'Class size', body: 'Ten more students per class means less individual feedback. Resource gaps are converted into learning outcomes.', options: [
      o('Small classes', 'More individual feedback', { edu: 2, mental: 2 }, .6),
      o('Large classes', 'Feedback is diluted', { edu: -1, mental: -2 }, .4)
    ] }),

  E('e_chore2', 9, 'K3', 'K3',
    { title: '家务与执行功能', body: '适度的家务不是童工，而是计划与责任感的练习。关键在于是否挤占学习时间。', options: [
      o('适度分担家务', '培养执行功能', { mental: 4, relations: 3 }, .65),
      o('承担过重家务', '学习时间被挤压', { edu: -1, mental: -4 }, .35)
    ] },
    { title: 'Chores and executive function', body: 'Moderate chores are not child labour but practice in planning — unless they crowd out study time.', options: [
      o('Share modest chores', 'Builds executive function', { mental: 4, relations: 3 }, .65),
      o('Carry a heavy load', 'Study time is squeezed', { edu: -1, mental: -4 }, .35)
    ] }),

  E('e_sanitation2', 10, 'K5', 'K2',
    { title: '干净的水', body: '清洁饮水与污水处理让儿童死亡率断崖式下降。它比任何特效药都更普及。', options: [
      o('有自来水与排污系统', '切断水源性传染病', { health: 10, edu: 1 }, .8),
      o('取水困难', '反复感染拖累出勤', { health: -10, edu: -1 }, .2)
    ] },
    { title: 'Clean water', body: 'Clean water and sanitation made child mortality collapse — more widely than any wonder drug.', options: [
      o('Running water and sewers', 'Cuts waterborne disease', { health: 10, edu: 1 }, .8),
      o('Hard to fetch water', 'Repeated infections hurt attendance', { health: -10, edu: -1 }, .2)
    ] }),

  E('e_repeat2', 11, 'K7', 'K3',
    { title: '留级', body: '留级常被视为补救，研究却显示它往往提高辍学率。标签会自我实现。', options: [
      o('获得针对性辅导', '补救而非贴标签', { edu: 2, mental: 2 }, .6),
      o('被要求留级', '挫败感增加辍学风险', { edu: -2, mental: -5 }, .4)
    ] },
    { title: 'Repeating a year', body: 'Retention is often sold as a remedy, yet research links it to higher dropout. Labels can self-fulfil.', options: [
      o('Get targeted tutoring', 'Remedy rather than label', { edu: 2, mental: 2 }, .6),
      o('Held back a year', 'Frustration raises dropout risk', { edu: -2, mental: -5 }, .4)
    ] }),

  E('e_schoolgap2', 13, 'K3', 'K3',
    { title: '性别与就学', body: '在许多地区，女孩的入学率仍低于男孩。家庭的取舍往往由收入冲击决定。', options: [
      o('继续升学', '教育回报跨越性别', { edu: 2, status: 3 }, .6),
      o('因家境辍学', '短期节省换来长期差距', { wealth: 2, edu: -2, mental: -3 }, .4)
    ] },
    { title: 'Gender and schooling', body: 'In many regions girls still enrol at lower rates. Household trade-offs are often triggered by income shocks.', options: [
      o('Stay in school', 'Returns cross gender lines', { edu: 2, status: 3 }, .6),
      o('Leave due to hardship', 'Short-term saving, long-term gap', { wealth: 2, edu: -2, mental: -3 }, .4)
    ] }),

  E('e_teenwork2', 14, 'K4', 'K4',
    { title: '少年打工', body: '每周工作超过一定小时数，学业回报开始下降。收入是眼前的，代价是延迟的。', options: [
      o('限制在少量兼职', '兼顾收入与学习', { wealth: 3, edu: 1 }, .65),
      o('长时间工作', '当前收入换未来机会', { wealth: 8, edu: -2, health: -3 }, .35)
    ] },
    { title: 'Teenage work', body: 'Beyond a few hours a week, work starts to crowd out returns to study. Income is immediate; the cost is delayed.', options: [
      o('Limit to a few hours', 'Balance income and study', { wealth: 3, edu: 1 }, .65),
      o('Work long hours', 'Present income for future opportunity', { wealth: 8, edu: -2, health: -3 }, .35)
    ] }),

  E('e_addiction2', 16, 'K7', 'K7',
    { title: '成瘾的概率', body: '成瘾率随可得性与同伴环境变化，并非单纯意志问题。早期尝试会改变后续概率。', options: [
      o('远离高风险环境', '降低暴露概率', { health: 6, mental: 4 }, .65),
      o('尝试成瘾物质', '概率尾部风险', { health: -9, mental: -6, wealth: -4 }, .35)
    ] },
    { title: 'The odds of addiction', body: 'Addiction rates track availability and peer environment, not just willpower. Early exposure shifts later odds.', options: [
      o('Avoid high-risk settings', 'Lower exposure probability', { health: 6, mental: 4 }, .65),
      o('Try addictive substances', 'Tail risk', { health: -9, mental: -6, wealth: -4 }, .35)
    ] }),

  E('e_dropout2', 17, 'K7', 'K3',
    { title: '辍学的岔路', body: '一次退学看似省下几年，代价却会在几十年里以收入和健康的复利形式回归。', options: [
      o('完成学业', '延迟回报兑现', { edu: 3, mental: -4 }, .6),
      o('立刻工作', '提前兑现，上限更低', { wealth: 7, edu: -2, status: -3 }, .4)
    ] },
    { title: 'The dropout fork', body: 'Leaving school seems to save years, but the cost returns compounded in income and health decades later.', options: [
      o('Finish school', 'Delayed returns pay out', { edu: 3, mental: -4 }, .6),
      o('Work immediately', 'Early pay, lower ceiling', { wealth: 7, edu: -2, status: -3 }, .4)
    ] }),

  E('e_college2', 18, 'K3', 'K3',
    { title: '大学溢价', body: '大学学历的平均收入溢价依然为正，但校际与专业间差异巨大。平均值不等于你的结果。', options: [
      o('进入高回报项目', '人力资本加杠杆', { edu: 4, wealth: -6, status: 5 }, .6),
      o('进入低回报项目', '付出成本却回报有限', { edu: 1, wealth: -7, mental: -3 }, .4)
    ] },
    { title: 'The college premium', body: 'The average earnings premium of a degree is still positive, but it varies hugely by institution and field.', options: [
      o('Enter a high-return programme', 'Leverage human capital', { edu: 4, wealth: -6, status: 5 }, .6),
      o('Enter a low-return programme', 'Costs paid, limited payoff', { edu: 1, wealth: -7, mental: -3 }, .4)
    ] }),

  E('e_debtstudent2', 20, 'K4', 'K4',
    { title: '教育贷款', body: '借贷能打开教育机会，也可能把风险提前锁定。回报不足时，债务不会自动消失。', options: [
      o('小额借贷并完成学业', '回报覆盖成本', { edu: 2, wealth: -5, status: 3 }, .6),
      o('大额借贷却中断', '债务先于回报到来', { wealth: -12, mental: -6 }, .4)
    ] },
    { title: 'Student debt', body: 'Borrowing opens access but locks in risk. When returns fall short, the debt does not disappear.', options: [
      o('Borrow modestly and finish', 'Returns cover the cost', { edu: 2, wealth: -5, status: 3 }, .6),
      o('Borrow heavily and drop out', 'Debt arrives before returns', { wealth: -12, mental: -6 }, .4)
    ] }),

  E('e_fieldstudy2', 21, 'K3', 'K3',
    { title: '专业选择', body: '同一学历在不同专业的回报相差数倍，而多数人在信息不足时做出选择。', options: [
      o('选择需求增长领域', '供需决定回报', { edu: 2, wealth: 4, status: 4 }, .6),
      o('追随过时热门', '毕业时供需已变', { edu: 1, wealth: -4, mental: -3 }, .4)
    ] },
    { title: 'Choosing a field', body: 'Returns to the same degree vary several-fold across fields, yet most choose with incomplete information.', options: [
      o('Pick a growing field', 'Supply and demand set returns', { edu: 2, wealth: 4, status: 4 }, .6),
      o('Chase a fading trend', 'Demand has shifted by graduation', { edu: 1, wealth: -4, mental: -3 }, .4)
    ] }),

  E('e_discrimination2', 22, 'K8', 'K7',
    { title: '简历上的名字', body: '同样的简历，换了姓名就可能收到不同的回音。差异来自统计性歧视，而非能力。', options: [
      o('进入公平的招聘流程', '机会由能力决定', { wealth: 5, status: 4, mental: 3 }, .6),
      o('遭遇偏见', '机会被身份过滤', { wealth: -5, status: -4, mental: -5 }, .4)
    ] },
    { title: 'The name on the résumé', body: 'Identical résumés get different replies when names change. The gap is statistical discrimination, not ability.', options: [
      o('A fair hiring process', 'Opportunity follows ability', { wealth: 5, status: 4, mental: 3 }, .6),
      o('Facing bias', 'Opportunity filtered by identity', { wealth: -5, status: -4, mental: -5 }, .4)
    ] }),

  E('e_gig2', 23, 'K4', 'K4',
    { title: '平台工作', body: '灵活就业提供现金与自由，却不提供失业与工伤缓冲。收入方差由个人承担。', options: [
      o('作为补充收入', '保留主业保障', { wealth: 5, mental: 2 }, .65),
      o('作为唯一收入', '高波动无保障', { wealth: 8, health: -5, mental: -5 }, .35)
    ] },
    { title: 'Platform work', body: 'Gig work offers cash and freedom, not unemployment or injury cover. Income variance is borne personally.', options: [
      o('As extra income', 'Keep the safety net', { wealth: 5, mental: 2 }, .65),
      o('As the only income', 'High variance, no cover', { wealth: 8, health: -5, mental: -5 }, .35)
    ] }),

  E('e_healthinsurance2', 25, 'K5', 'K5',
    { title: '保险的边界', body: '有没有保险，决定一次疾病是花掉积蓄还是中断治疗。风险池把概率变成可承受的支出。', options: [
      o('有充分医保', '风险被社会化', { health: 7, wealth: -3, mental: 4 }, .7),
      o('自费为主', '因病致贫的概率上升', { health: -8, wealth: -9, mental: -5 }, .3)
    ] },
    { title: 'The edge of insurance', body: 'Insurance decides whether an illness drains savings or interrupts treatment. Pooling turns risk into a bearable cost.', options: [
      o('Adequate cover', 'Risk is socialised', { health: 7, wealth: -3, mental: 4 }, .7),
      o('Mostly out of pocket', 'Medical impoverishment risk rises', { health: -8, wealth: -9, mental: -5 }, .3)
    ] }),

  E('e_skillmismatch2', 26, 'K3', 'K3',
    { title: '过度教育', body: '学历高于岗位要求，并不会自动兑现工资。错配是教育扩张的常见副产品。', options: [
      o('找到对口岗位', '学历被正确定价', { wealth: 6, status: 5 }, .6),
      o('接受低门槛工作', '学历闲置，回报折损', { wealth: -3, mental: -5 }, .4)
    ] },
    { title: 'Overeducation', body: 'A credential above the job’s requirement does not automatically pay. Mismatch is a common by-product of expansion.', options: [
      o('Find a matching role', 'The credential is priced correctly', { wealth: 6, status: 5 }, .6),
      o('Take a low-skill job', 'Credential idle, returns discounted', { wealth: -3, mental: -5 }, .4)
    ] }),

  E('e_savingsrate2', 28, 'K6', 'K6',
    { title: '储蓄率的复利', body: '储蓄的意义不在金额，而在于它能否跨过坏运气。复利放大耐心，也放大起点差异。', options: [
      o('持续储蓄', '自我保险累积', { wealth: 12, mental: -2 }, .65),
      o('消费为主', '抗风险能力不足', { wealth: -5, mental: 6 }, .35)
    ] },
    { title: 'The savings rate', body: 'Savings matter less for their size than for crossing bad luck. Compounding rewards patience and starting position.', options: [
      o('Save consistently', 'Self-insurance builds up', { wealth: 12, mental: -2 }, .65),
      o('Spend mostly', 'Little buffer against shocks', { wealth: -5, mental: 6 }, .35)
    ] }),

  E('e_homeownership2', 29, 'K4', 'K4',
    { title: '住房与财富', body: '房价上涨时，有房者的财富自动增长，租房者却被挤出。资产价格重分配了努力。', options: [
      o('持有自住房', '分享资产升值', { wealth: 12, status: 4, mental: -3 }, .6),
      o('长期租房', '积累被租金稀释', { wealth: -4, mental: 3 }, .4)
    ] },
    { title: 'Housing and wealth', body: 'When prices rise, owners gain automatically while renters are squeezed out. Asset prices redistribute effort.', options: [
      o('Own a home', 'Share in capital gains', { wealth: 12, status: 4, mental: -3 }, .6),
      o('Rent long term', 'Savings diluted by rent', { wealth: -4, mental: 3 }, .4)
    ] }),

  E('e_wagegap2', 30, 'K4', 'K4',
    { title: '工资分布', body: '收入增长长期集中在顶端，中位数停滞。你落在哪一段，很大程度由起点决定。', options: [
      o('进入高增长行业', '分享生产率红利', { wealth: 10, status: 6 }, .55),
      o('停留在低增长行业', '工资停滞', { wealth: -4, status: -3, mental: -3 }, .45)
    ] },
    { title: 'The wage distribution', body: 'Income growth has concentrated at the top while the median stagnates. Where you land depends heavily on starting point.', options: [
      o('Enter a high-growth sector', 'Share productivity gains', { wealth: 10, status: 6 }, .55),
      o('Stay in a low-growth sector', 'Wages stagnate', { wealth: -4, status: -3, mental: -3 }, .45)
    ] }),

  E('e_negotiation2', 31, 'K7', 'K7',
    { title: '谈薪', body: '同样的岗位，主动谈薪者起薪更高，而女性更常被劝阻。规则不写进合同，却写进结果。', options: [
      o('主动谈判', '捕获应得回报', { wealth: 7, status: 4, mental: 2 }, .6),
      o('接受初始报价', '长期差距累积', { wealth: -3, mental: -2 }, .4)
    ] },
    { title: 'Negotiating pay', body: 'Proactive negotiators start higher for the same role, and women are often discouraged. The rule is unwritten but real.', options: [
      o('Negotiate actively', 'Capture the due return', { wealth: 7, status: 4, mental: 2 }, .6),
      o('Accept the first offer', 'The gap compounds', { wealth: -3, mental: -2 }, .4)
    ] }),

  E('e_pregnancy2', 32, 'K6', 'K6',
    { title: '孕产保障', body: '产假与产前护理的有无，把同样的怀孕变成不同的健康与收入轨迹。', options: [
      o('有产前护理与产假', '风险由制度分担', { health: 8, wealth: 3, mental: 4 }, .7),
      o('缺乏保障', '健康与收入同时承压', { health: -9, wealth: -7, mental: -5 }, .3)
    ] },
    { title: 'Maternity protection', body: 'Prenatal care and leave turn the same pregnancy into different health and income trajectories.', options: [
      o('Care and paid leave', 'Risk shared by institutions', { health: 8, wealth: 3, mental: 4 }, .7),
      o('No protection', 'Health and income both strained', { health: -9, wealth: -7, mental: -5 }, .3)
    ] }),

  E('e_mentalhealth2', 34, 'K5', 'K2',
    { title: '心理疾病的概率', body: '多数心理问题在壮年出现，治疗可及性决定它是短暂插曲还是长期病程。', options: [
      o('及时获得治疗', '缩短病程', { mental: 11, health: 3, wealth: -5 }, .65),
      o('无人可求助', '慢性化风险上升', { mental: -10, health: -5 }, .35)
    ] },
    { title: 'The odds of mental illness', body: 'Most mental disorders emerge in prime working years; access decides whether they are brief or chronic.', options: [
      o('Get timely treatment', 'Shorten the episode', { mental: 11, health: 3, wealth: -5 }, .65),
      o('No one to turn to', 'Risk of chronicity rises', { mental: -10, health: -5 }, .35)
    ] }),

  E('e_automation2', 35, 'K7', 'K7',
    { title: '自动化冲击', body: '技术替代的是任务而非职业。是否会再培训，决定你被挤出还是被抬升。', options: [
      o('提前学习新技能', '与机器互补', { edu: 2, wealth: 5, status: 4 }, .6),
      o('维持原有技能', '需求逐步萎缩', { wealth: -6, status: -4, mental: -4 }, .4)
    ] },
    { title: 'The automation shock', body: 'Technology replaces tasks, not jobs. Retraining decides whether you are displaced or lifted.', options: [
      o('Learn new skills early', 'Complement the machine', { edu: 2, wealth: 5, status: 4 }, .6),
      o('Keep the old skills', 'Demand slowly shrinks', { wealth: -6, status: -4, mental: -4 }, .4)
    ] }),

  E('e_screening2', 37, 'K5', 'K5',
    { title: '早筛的价值', body: '筛查把疾病从「发现即晚期」变成「可治疗」，是性价比最高的医疗投资之一。', options: [
      o('定期筛查', '早期发现改变结局', { health: 9, wealth: -2 }, .75),
      o('从不检查', '风险不可见', { health: -7 }, .25)
    ] },
    { title: 'The value of screening', body: 'Screening turns “too late” into “treatable” — one of the best-value medical investments.', options: [
      o('Get regular screening', 'Early detection changes outcomes', { health: 9, wealth: -2 }, .75),
      o('Never get checked', 'The risk stays invisible', { health: -7 }, .25)
    ] }),

  E('e_emergency2', 39, 'K5', 'K5',
    { title: '急救的距离', body: '急救响应时间和创伤中心密度，把同一场意外变成不同的生存概率。', options: [
      o('急救体系完善', '黄金时间内得到救治', { health: 8, wealth: -3 }, .75),
      o('远离医疗资源', '可及性决定生死', { health: -13, mental: -4 }, .25)
    ] },
    { title: 'The distance to care', body: 'Response times and trauma-centre density turn the same accident into different survival odds.', options: [
      o('A strong emergency system', 'Treated in the golden hour', { health: 8, wealth: -3 }, .75),
      o('Far from care', 'Access decides survival', { health: -13, mental: -4 }, .25)
    ] }),

  E('e_unemployment2', 40, 'K6', 'K6',
    { title: '失业的疤痕', body: '长期失业会降低后续收入，即使重新就业。缓冲层厚薄决定伤害深浅。', options: [
      o('有救济与再培训', '缩短疤痕期', { wealth: 3, mental: 3, edu: 1 }, .65),
      o('独自承受', '收入与信心双降', { wealth: -11, mental: -8 }, .35)
    ] },
    { title: 'The scar of unemployment', body: 'Long-term unemployment lowers later earnings even after re-employment. Thick buffers limit the damage.', options: [
      o('Benefits and retraining', 'Shorten the scarring period', { wealth: 3, mental: 3, edu: 1 }, .65),
      o('Cope alone', 'Income and confidence fall', { wealth: -11, mental: -8 }, .35)
    ] }),

  E('e_socialmobility2', 42, 'K3', 'K3',
    { title: '代际流动', body: '父母收入与子女收入的相关系数，衡量一个社会阶层复制的程度。教育是最主要的闸门。', options: [
      o('教育机会均等', '流动通道打开', { edu: 3, status: 4, mental: 3 }, .6),
      o('资源向少数集中', '阶层固化', { edu: -2, status: -3 }, .4)
    ] },
    { title: 'Intergenerational mobility', body: 'The correlation between parents’ and children’s income measures how far a society reproduces itself.', options: [
      o('Equal educational access', 'Mobility channels open', { edu: 3, status: 4, mental: 3 }, .6),
      o('Resources concentrated', 'Classes harden', { edu: -2, status: -3 }, .4)
    ] }),

  E('e_wealthgap2', 44, 'K4', 'K4',
    { title: '财富集中', body: '财富的增速常高于劳动收入，起点差异因此被放大。工资单无法解释全部不平等。', options: [
      o('持有增值资产', '分享资本回报', { wealth: 13, status: 5 }, .55),
      o('仅有劳动收入', '被资产通胀甩开', { wealth: -5, mental: -3 }, .45)
    ] },
    { title: 'Wealth concentration', body: 'Wealth often grows faster than wages, amplifying starting gaps. A payslip cannot explain all inequality.', options: [
      o('Hold appreciating assets', 'Share capital returns', { wealth: 13, status: 5 }, .55),
      o('Only labour income', 'Left behind by asset inflation', { wealth: -5, mental: -3 }, .45)
    ] }),

  E('e_chronicstress2', 45, 'K2', 'K2',
    { title: '慢性压力的代价', body: '长期压力通过炎症与睡眠损害健康，其影响要多年后才显现。', options: [
      o('有效管理压力', '降低长期炎症负担', { health: 7, mental: 6 }, .6),
      o('持续高压', '延迟的健康账单', { health: -9, mental: -7 }, .4)
    ] },
    { title: 'The cost of chronic stress', body: 'Long-term stress harms health through inflammation and sleep, with effects that appear only years later.', options: [
      o('Manage stress well', 'Lower long-term inflammatory load', { health: 7, mental: 6 }, .6),
      o('Stay under pressure', 'A delayed health bill', { health: -9, mental: -7 }, .4)
    ] },
    { when: (life) => life.health < 60 }),

  E('e_vaccineadult2', 47, 'K5', 'K2',
    { title: '成年疫苗', body: '疫苗不只属于儿童。成年人是否接种，决定流感与肺炎在老年时是否会致命。', options: [
      o('按建议接种', '降低后期重症风险', { health: 7 }, .7),
      o('从不接种', '风险累积到晚年', { health: -7 }, .3)
    ] },
    { title: 'Adult vaccination', body: 'Vaccines are not only for children. Adult uptake decides whether flu and pneumonia turn fatal later.', options: [
      o('Follow recommendations', 'Lower later severe-disease risk', { health: 7 }, .7),
      o('Never vaccinated', 'Risk accumulates into old age', { health: -7 }, .3)
    ] }),

  E('e_caregiving2', 49, 'K6', 'K6',
    { title: '夹心一代', body: '同时抚养子女与照护父母，时间成本往往落在收入最低的家庭成员身上。', options: [
      o('有公共照护支持', '缓冲双重负担', { wealth: 5, mental: 5, relations: 3 }, .65),
      o('全部自行承担', '时间与收入双重损失', { wealth: -9, mental: -8, relations: -3 }, .35)
    ] },
    { title: 'The sandwich generation', body: 'Raising children while caring for parents: the time cost falls on the lowest earner in the household.', options: [
      o('Public care support', 'Buffer the double burden', { wealth: 5, mental: 5, relations: 3 }, .65),
      o('Carry it all alone', 'Both time and income lost', { wealth: -9, mental: -8, relations: -3 }, .35)
    ] },
    { when: (life) => life.choices.some(c => c.eventId === 'e_parent') }),

  E('e_disability2', 51, 'K5', 'K2',
    { title: '失能风险', body: '慢性病与意外伤害会转化为长期失能。康复服务决定这是一段插曲还是终点。', options: [
      o('及时康复与改造', '保留生活能力', { health: 8, wealth: -5 }, .65),
      o('缺乏康复', '功能加速衰退', { health: -11, mental: -6 }, .35)
    ] },
    { title: 'Disability risk', body: 'Chronic disease and injury can become long-term disability. Rehabilitation decides whether it is an episode or an end.', options: [
      o('Early rehab and adaptation', 'Preserve daily function', { health: 8, wealth: -5 }, .65),
      o('No rehab', 'Function declines fast', { health: -11, mental: -6 }, .35)
    ] },
    { when: (life) => life.health < 60 }),

  E('e_layoff2', 53, 'K6', 'K6',
    { title: '中年裁员', body: '中年再就业更难，因为工资高于生产率时企业先裁老员工。经验既是资产也是价格。', options: [
      o('再培训并转型', '重置职业曲线', { edu: 2, wealth: -7, mental: 3 }, .55),
      o('长期待业', '技能贬值', { wealth: -12, mental: -9, status: -4 }, .45)
    ] },
    { title: 'Mid-career layoff', body: 'Older workers are cut first when wages exceed productivity. Experience is both an asset and a price.', options: [
      o('Retrain and pivot', 'Reset the career curve', { edu: 2, wealth: -7, mental: 3 }, .55),
      o('Long-term joblessness', 'Skills depreciate', { wealth: -12, mental: -9, status: -4 }, .45)
    ] }),

  E('e_retiregap2', 55, 'K6', 'K6',
    { title: '养老金缺口', body: '预期寿命越长，账户越容易耗尽。个人储蓄与国家制度共同决定晚年是否体面。', options: [
      o('提高储蓄', '自我保险加厚', { wealth: 11, mental: -3 }, .6),
      o('依赖公共养老金', '把风险交给制度', { mental: 4, wealth: -2 }, .4)
    ] },
    { title: 'The pension gap', body: 'The longer we live, the more likely savings run out. Personal thrift and public systems decide later dignity.', options: [
      o('Save more', 'Thicken self-insurance', { wealth: 11, mental: -3 }, .6),
      o('Rely on public pensions', 'Shift risk to the system', { mental: 4, wealth: -2 }, .4)
    ] }),

  E('e_exercise2', 57, 'K2', 'K2',
    { title: '运动的复利', body: '规律活动降低全因死亡率，效果接近部分药物，却没有专利与价格。', options: [
      o('保持规律运动', '延缓功能衰退', { health: 9, mental: 5 }, .65),
      o('长期久坐', '风险悄悄累积', { health: -8, mental: -4 }, .35)
    ] },
    { title: 'The compounding of exercise', body: 'Regular activity lowers all-cause mortality like some drugs — without a patent or price tag.', options: [
      o('Keep exercising', 'Delay functional decline', { health: 9, mental: 5 }, .65),
      o('Stay sedentary', 'Risk quietly accumulates', { health: -8, mental: -4 }, .35)
    ] }),

  E('e_loneliness2', 59, 'K8', 'K8',
    { title: '孤独的死亡率', body: '社会隔离对死亡风险的影响接近吸烟。它不写在诊断书上，却写在寿命里。', options: [
      o('维持社会连接', '关系存量兑现', { relations: 9, mental: 7, health: 3 }, .65),
      o('逐渐脱离社会', '被低估的风险', { relations: -8, mental: -7, health: -4 }, .35)
    ] },
    { title: 'The mortality of loneliness', body: 'Social isolation affects mortality roughly like smoking — absent from the chart, present in the lifespan.', options: [
      o('Maintain social ties', 'Relationship stock pays out', { relations: 9, mental: 7, health: 3 }, .65),
      o('Withdraw socially', 'An underrated risk', { relations: -8, mental: -7, health: -4 }, .35)
    ] }),

  E('e_medication2', 61, 'K5', 'K2',
    { title: '用药依从性', body: '能否长期负担并按时服药，把同一种慢性病分成两种晚年。', options: [
      o('规律服药', '稳定控制病情', { health: 8, wealth: -7 }, .7),
      o('断续停药', '并发症风险反弹', { health: -10, mental: -3 }, .3)
    ] },
    { title: 'Medication adherence', body: 'Affordability and adherence split one chronic illness into two different old ages.', options: [
      o('Take meds consistently', 'Keep the disease stable', { health: 8, wealth: -7 }, .7),
      o('Skip doses', 'Complication risk rebounds', { health: -10, mental: -3 }, .3)
    ] }),

  E('e_cognitive2', 63, 'K2', 'K2',
    { title: '认知储备', body: '教育与持续用脑构建认知储备，延缓痴呆的临床表现。储备来自几十年前的投入。', options: [
      o('保持阅读与社交', '储备延缓衰退', { mental: 8, edu: 1, health: 2 }, .65),
      o('停止学习', '储备消耗更快', { mental: -8, health: -4 }, .35)
    ] },
    { title: 'Cognitive reserve', body: 'Education and lifelong mental activity build reserve that delays dementia — built decades earlier.', options: [
      o('Keep reading and socialising', 'Reserve delays decline', { mental: 8, edu: 1, health: 2 }, .65),
      o('Stop learning', 'Reserve runs down faster', { mental: -8, health: -4 }, .35)
    ] }),

  E('e_longtermcare2', 65, 'K6', 'K6',
    { title: '长期护理', body: '长期护理保险是否存在，决定了失能后的负担落在社会还是家庭。', options: [
      o('有长期护理保险', '风险社会化', { wealth: 3, mental: 6 }, .7),
      o('由家人承担', '负担转移给亲人', { relations: -6, mental: -7 }, .3)
    ] },
    { title: 'Long-term care', body: 'Whether long-term care is insured decides if disability burdens society or the family.', options: [
      o('Long-term care cover', 'Risk is socialised', { wealth: 3, mental: 6 }, .7),
      o('Family provides care', 'Burden shifts to relatives', { relations: -6, mental: -7 }, .3)
    ] },
    { when: (life) => life.policy.insurance }),

  E('e_pensiongap2', 67, 'K6', 'K6',
    { title: '养老金充足率', body: '替代率决定退休后能维持多少生活水平。制度差异比个人努力更能解释差距。', options: [
      o('高替代率制度', '晚年收入稳定', { wealth: 7, mental: 5 }, .65),
      o('低替代率制度', '被迫继续工作', { wealth: -5, health: -5 }, .35)
    ] },
    { title: 'Pension adequacy', body: 'Replacement rates decide how much living standard survives retirement — institutions explain more than effort.', options: [
      o('A high-replacement system', 'Stable income in old age', { wealth: 7, mental: 5 }, .65),
      o('A low-replacement system', 'Forced to keep working', { wealth: -5, health: -5 }, .35)
    ] },
    { when: (life) => life.policy.insurance || life.country.gdp < 12000 }),

  E('e_fallrisk2', 69, 'K5', 'K2',
    { title: '跌倒预防', body: '跌倒后的恢复速度取决于康复与居家改造，而不只是运气。', options: [
      o('改造居家并锻炼', '降低跌倒与失能', { health: 7, wealth: -4 }, .7),
      o('不作调整', '风险随年龄上升', { health: -9, mental: -4 }, .3)
    ] },
    { title: 'Fall prevention', body: 'Recovery from a fall depends on rehab and home adaptation, not just luck.', options: [
      o('Adapt the home and exercise', 'Reduce falls and disability', { health: 7, wealth: -4 }, .7),
      o('Make no changes', 'Risk rises with age', { health: -9, mental: -4 }, .3)
    ] }),

  E('e_nutritionelder2', 71, 'K2', 'K2',
    { title: '老年营养', body: '食欲下降与吸收变差不等于「吃少就好」。营养不良会加速肌肉流失与失能。', options: [
      o('营养干预', '维持肌肉与免疫', { health: 7, mental: 3 }, .65),
      o('忽视营养', '衰弱加速', { health: -8, relations: -2 }, .35)
    ] },
    { title: 'Nutrition in old age', body: 'Lower appetite and absorption do not mean “eat less”. Malnutrition accelerates frailty.', options: [
      o('Nutritional support', 'Preserve muscle and immunity', { health: 7, mental: 3 }, .65),
      o('Ignore nutrition', 'Frailty accelerates', { health: -8, relations: -2 }, .35)
    ] }),

  E('e_digitaldivide2', 73, 'K4', 'K4',
    { title: '数字鸿沟', body: '挂号、缴费与证明逐步线上化。不会使用数字工具，就直接失去服务可及性。', options: [
      o('获得数字帮助', '服务仍然可达', { health: 4, mental: 4, relations: 3 }, .65),
      o('被数字排除', '服务变得遥远', { health: -5, mental: -6, wealth: -3 }, .35)
    ] },
    { title: 'The digital divide', body: 'As bookings and payments move online, lacking digital skills means losing access to services.', options: [
      o('Get digital assistance', 'Services remain reachable', { health: 4, mental: 4, relations: 3 }, .65),
      o('Digitally excluded', 'Services drift away', { health: -5, mental: -6, wealth: -3 }, .35)
    ] }),

  E('e_hospice2', 75, 'K5', 'K5',
    { title: '舒缓治疗', body: '姑息治疗在部分国家显著改善临终质量，却常被误读为放弃。选择取决于制度是否提供。', options: [
      o('选择舒缓治疗', '舒适优先', { mental: 8, health: 3, wealth: -5 }, .7),
      o('继续积极治疗', '延长生命但负担更重', { health: -4, mental: -5, wealth: -8 }, .3)
    ] },
    { title: 'Palliative care', body: 'Palliative care markedly improves dying in some countries but is often misread as giving up.', options: [
      o('Choose palliative care', 'Comfort first', { mental: 8, health: 3, wealth: -5 }, .7),
      o('Continue aggressive treatment', 'Longer life, heavier burden', { health: -4, mental: -5, wealth: -8 }, .3)
    ] }),

  E('e_survivorship2', 78, 'K8', 'K8',
    { title: '沉默的分母', body: '你听到的长寿秘诀都来自活下来的人。看不见的分母，让经验之谈系统性偏乐观。', options: [
      o('意识到样本偏差', '谨慎对待经验', { mental: 7, edu: 1 }, .7),
      o('照搬幸存者故事', '被偏差误导', { mental: -5, health: -3 }, .3)
    ] },
    { title: 'The silent denominator', body: 'Every longevity tip you hear comes from a survivor. The invisible denominator makes advice systematically optimistic.', options: [
      o('Notice the sampling bias', 'Treat anecdotes with care', { mental: 7, edu: 1 }, .7),
      o('Copy survivor stories', 'Misled by the bias', { mental: -5, health: -3 }, .3)
    ] }),

  E('e_final2', 82, 'K8', 'K8',
    { title: '最后一次校准', body: '回望一生，你更能分清哪些是选择、哪些是概率。理解随机性，才不会把结果误认为能力。', options: [
      o('接受概率', '区分运气与决策', { mental: 9, edu: 1 }, .7),
      o('重写叙事', '事后归因的诱惑', { mental: -5 }, .3)
    ] },
    { title: 'One last calibration', body: 'Looking back, you can separate choices from odds. Understanding randomness stops you reading outcomes as skill.', options: [
      o('Accept probability', 'Separate luck from decisions', { mental: 9, edu: 1 }, .7),
      o('Rewrite the narrative', 'The lure of hindsight', { mental: -5 }, .3)
    ] })
];
