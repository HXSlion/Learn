/* ============================================================
   Learn · 阅读范式实验工坊 v2 数据（范式 D / F / G）
   - 范式 D：变焦纸面（StretchText 无级透视阅读）
   - 范式 F：助教红笔诊疗室（病例解剖 + 找茬批改）
   - 范式 G：发明者现场（冲突 → 碰壁 → 破局三幕故事流）
   严格遵守写作规范：零 AI 教辅腔 · 一课讲透 1 件事 · DKU 英文原词精准锚定
   ============================================================ */

export const SAMPLES_DFG = {
  /* ════════════════════════════════════════════════════════════
     专题 1：CS 201 · 拆透 public class Main & main(String[] args)
     ════════════════════════════════════════════════════════════ */
  "cs-main": {
    /* ── 范式 D：变焦纸面（StretchText） ── */
    zoom: {
      intro:
        "调整顶部焦距，体验同一份学案从「1 分钟脉络速览」到「完整讲义」再到「追根究底」的平滑呼吸；也可以直接点击文中有细微点线的词块，让解释就在原地长开。",
      blocks: [
        {
          id: "z-m1",
          sec: "01 · 为什么要有最外层的 class？",
          core:
            "在 Python 里，你可以直接在文件第 1 行写 <code>print(\"Hello\")</code>。但 Java 规定一切代码都必须放进一个叫 {{cls}} 的蓝图容器里，并且如果它带了 {{pub1}}，磁盘上的文件名必须一字不差地叫 <code>Main.java</code>。",
          expands: [
            {
              key: "cls",
              inline: "class Main",
              isCode: true,
              label: "class Main（类容器）",
              level: 2,
              tag: "完整讲义",
              body:
                "Java 是一门纯粹的面向对象语言（<strong>Object-Oriented Language</strong>），不允许函数散落在文件顶层。第 1 周你只需把 <code>class</code> 当成「装一组相关函数的文件夹」；到了第 2 周，它会正式变成「用来 <code>new</code> 对象的图纸」。"
            },
            {
              key: "pub1",
              inline: "public",
              isCode: true,
              label: "public（公开可见）",
              level: 3,
              tag: "追根究底",
              body:
                "启动你程序的 Java 虚拟机（JVM）位于类外部。加上 <code>public</code> 表示对外开放入口；同时为了编译器 <code>javac</code> 能按类名秒速定位源码文件，Java 强制规定 <code>public class X</code> 必须保存在 <code>X.java</code>（区分大小写）。"
            }
          ]
        },
        {
          id: "z-m2",
          sec: "02 · 入口那五个词，其实各司其职",
          core:
            "真正让程序动起来的，是 <code>public</code> {{static}} {{void}} {{main}}<code>(</code>{{args}}<code>)</code> 这一行签名。它不是无意义的咒语，而是写给 JVM 启动器看的五份契约。",
          expands: [
            {
              key: "static",
              inline: "static",
              isCode: true,
              label: "static（挂在图纸上）",
              level: 2,
              tag: "完整讲义 · 最易卡壳",
              body:
                "普通方法属于某一个具体对象（比如你得先 <code>new Dog()</code>，才能让这只狗叫）。但程序刚刚启动的那一微秒，<strong>内存里一个对象都还没来得及造出来</strong>！加上 <code>static</code>，意思就是「直接挂在 <code>Main</code> 图纸本身上，不用 <code>new</code> 对象就能立刻调用」。"
            },
            {
              key: "void",
              inline: "void",
              isCode: true,
              label: "void（无返回值）",
              level: 2,
              tag: "完整讲义",
              body:
                "Java 是静态类型语言（<strong>Static Typing</strong>），每个方法都必须提前交代「干完活交回什么类型的值」。<code>main</code> 跑完程序就直接结束了，不往外吐出计算结果，所以用 <code>void</code>（空返回）占位——就像 Python 里不写 <code>return</code> 默认返回 <code>None</code>，只不过 Java 要求明说。"
            },
            {
              key: "main",
              inline: "main",
              isCode: true,
              label: "main（约定暗号）",
              level: 3,
              tag: "追根究底",
              body:
                "一个项目里可能有几百个类、几千个方法，JVM 不像 Python 那样「从文件第 1 行往下跑」，而是专门认准名字叫 <code>main</code>、签名完全匹配的方法作为起点。哪怕你把 <code>main</code> 写在文件最底端，JVM 依然先执行它。"
            },
            {
              key: "args",
              inline: "String[] args",
              isCode: true,
              label: "String[] args（命令行参数）",
              level: 2,
              tag: "完整讲义",
              body:
                "一个字符串数组，用来接住你在终端启动程序时顺手传入的文字（比如 <code>java Main alice 2026</code>，那么 <code>args[0]</code> 就是 <code>\"alice\"</code>），对应 Python 里的 <code>sys.argv[1:]</code>。哪怕这次什么也不传，括号里也必须留出这个接口位，否则 JVM 认不出它是入口。顺便一提，变量名 <code>args</code> 可以改成别的词（比如 <code>input</code>），但类型 <code>String[]</code> 不能动。"
            }
          ]
        },
        {
          id: "z-m3",
          sec: "03 · 真正干活的那一句与 Python 对照",
          core:
            "把 {{println}} 放进花括号里，程序就能向控制台输出一行文字。注意 Java 不靠缩进断句，每条语句末尾必须写分号 <code>;</code>。如果对比 Python，它其实就是把 {{pyhide}} 全部摊在了明面上。",
          expands: [
            {
              key: "println",
              inline: "System.out.println(...)",
              isCode: true,
              label: "System.out.println(...)（标准输出）",
              level: 2,
              tag: "完整讲义",
              body:
                "拆成三截很好记：<code>System</code> 是系统工具类 → <code>out</code> 是指向屏幕的标准输出通道 → <code>println</code>（print line）是打印并换行。如果不想换行，换成 <code>System.out.print(...)</code> 即可。"
            },
            {
              key: "pyhide",
              inline: "Python 隐藏的入口层",
              label: "Python 平时帮你藏起来的等价层",
              level: 3,
              tag: "追根究底",
              body:
                "写大型 Python 工程时，你会看到 <code>if __name__ == \"__main__\":</code> 配合 <code>sys.argv</code>——那和 Java 的 <code>main(String[] args)</code> 本质上是同一件事。Python 选择让新手先忽略它们，Java 则选择从第 1 天就把大型工程的规范完整端上桌。"
            }
          ]
        }
      ],
      takeaways: [
        "<code>public class Main</code> 建代码容器，且必须存成同名文件 <code>Main.java</code>。",
        "<code>static</code> 是因为启动瞬间内存里还没有任何对象，JVM 只能直接调类上的静态方法。",
        "<code>void</code> 交代不返回值，<code>String[] args</code> 承接命令行参数（等价于 Python 的 <code>sys.argv[1:]</code>）。"
      ]
    },

    /* ── 范式 F：助教红笔诊疗室 ── */
    clinic: {
      paperKind: "code",
      docTitle: "Lab01.java",
      docMeta: "CS 201 · 第 1 周初次提交代码 · 共 3 处真实常见隐患",
      warmIntro:
        "先记住一条最实用的规则：Java 启动一个程序时，<code>javac</code> 会先核对「文件名是否与 <code>public class</code> 一致、语法和分号是否完整」；通过后，<code>JVM</code> 再去敲 <code>public static void main(String[] args)</code> 这扇大门。<br>现在换你来当 CS 201 助教——下面是一位刚从 Python 转过来的同学提交的 <code>Lab01.java</code>，里面混着正常代码和 <strong>3 处会让编译或运行直接失败的毛病</strong>。逐行点点看，把它们全揪出来：",
      lines: [
        {
          no: 1,
          code: "public class Hello {",
          bug: {
            prompt: "文件名叫 Lab01.java，但第 1 行写了 public class Hello，会出什么问题？",
            opts: [
              { text: "没问题，文件名和类名可以随便起不同的名字", ok: false, why: "普通非 public 类可以，但只要类前面带了 <code>public</code>，Java 强制要求类名和文件名一字不差。" },
              { text: "javac 编译直接报错：public 类的名字必须和文件名 Lab01.java 严格一致", ok: true, why: "揪得真准！<code>javac</code> 会立刻报 <code>class Hello is public, should be declared in a file named Hello.java</code>。" }
            ],
            fix: "public class Lab01 {",
            note: "记住「文件名 = public 类名 + .java」，且严格区分大小写。"
          }
        },
        {
          no: 2,
          code: "    public void main(String[] input) {",
          bug: {
            prompt: "第 2 行看起来很像入口签名，真正的致命缺漏在哪里？（留意 input 和 static）",
            opts: [
              { text: "参数名写成了 input，必须严格写成 args 才能运行", ok: false, why: "其实 <code>input</code> 完全合法！<code>args</code> 只是行业习惯的变量名，真正决定入口签名的是类型 <code>String[]</code>。" },
              { text: "漏掉了 static！程序启动时还没有对象实例，JVM 无法调用非静态的 main", ok: true, why: "非常敏锐！这行代码能骗过编译，但运行时 JVM 会立刻拒绝启动（<code>Main method is not static</code>）。" }
            ],
            fix: "    public static void main(String[] input) {",
            note: "参数名 <code>input</code> 或 <code>args</code> 都可以，但 <code>public static void main(String[] ...)</code> 里的修饰词一个不能少。"
          }
        },
        {
          no: 3,
          code: "        int count = 3;",
          okNote: "这一行完全规范：声明了整数变量 count 并以分号结尾。"
        },
        {
          no: 4,
          code: "        System.out.println(\"Hello, DKU! \" + count)",
          bug: {
            prompt: "从 Python 转过来的同学最容易在第 4 行犯什么老毛病？",
            opts: [
              { text: "不能把字符串和 int 用 + 拼在一起", ok: false, why: "Java 里字符串与数字用 <code>+</code> 拼接会自动把数字转成文字，这是合法的（和 Python 不同，Python 反倒会报 TypeError）。" },
              { text: "行尾漏掉了分号 ;，Java 不靠换行断句，javac 会直接报语法错误", ok: true, why: "一眼看穿！Python 靠换行和缩进结束语句，Java 靠分号 <code>;</code>，漏了它会报 <code>error: ';' expected</code>。" }
            ],
            fix: "        System.out.println(\"Hello, DKU! \" + count);",
            note: "花括号 <code>{ }</code> 后面不加分号，但普通执行语句末尾必须带 <code>;</code>。"
          }
        },
        {
          no: 5,
          code: "    }",
          okNote: "闭合 main 方法体的右花括号，配对正确。"
        },
        {
          no: 6,
          code: "}",
          okNote: "闭合整个类的右花括号，整份文件结构完整。"
        }
      ],
      goldTitle: "订正后的满分 Lab01.java",
      goldCode: `public class Lab01 {
    public static void main(String[] args) {
        int count = 3;
        System.out.println("Hello, DKU! " + count);
    }
}`
    },

    /* ── 范式 G：发明者现场（三幕剧） ── */
    story: {
      setting: "1995 · Sun Microsystems（James Gosling 团队设计 Java 语言规范）",
      acts: [
        {
          no: "第一幕 · 现场冲突",
          title: "为什么不能像写脚本那样，第 1 行直接开跑？",
          body:
            "1990 年代初，团队在写面向机顶盒与大型企业服务器的语言 Java。当时 C/C++ 大项目经常被两件事折磨：全局变量满天飞导致命名撞车，以及代码运行到一半才暴露类型错配。设计团队定下一条核心原则：<strong>在 Java 的世界里，没有任何代码可以脱离类（<code>class</code>）漂浮在外面</strong>——每个函数、每个变量都必须有清晰的归属边界。",
          beat: {
            kind: "choice",
            prompt: "站在这个设计目标上想一步：如果一个项目里有 200 个类文件，用户敲下 <code>java Main</code> 启动程序时，虚拟机面临的第一个难题是什么？",
            opts: [
              { text: "电脑屏幕不够大，没法同时显示 200 个文件", ok: false, why: "虚拟机跑的是编译后的字节码，不在乎屏幕大小；它真正发愁的是「先执行哪一段代码」。" },
              { text: "内存里此刻一个对象都还没造出来，它既要定位哪个类、又得在不 new 对象的前提下找到起点", ok: true, why: "正中核心矛盾！如果入口方法依赖某个对象，就会陷入「先有鸡还是先有蛋」的死循环。" }
            ]
          }
        },
        {
          no: "第二幕 · 朴素方案翻车",
          title: "试试把规则放宽：如果去掉 static 或去掉类名约定会怎样？",
          body:
            "很多初学者会想：既然觉得 5 行太啰嗦，当初发明者为什么不干脆简化掉呢？点下面两种「朴素简化方案」，看看当年设计者在推演时怎么撞了墙：",
          beat: {
            kind: "try-naive",
            trials: [
              {
                label: "朴素方案 A：不要 static，让 JVM 自动帮你 new Main()",
                crash: "翻车现场：如果工程师给 Main 写了需要传参的构造函数 Main(String configPath)，JVM 根本猜不到该传什么参数，启动直接卡死。",
                lesson: "所以启动入口绝不能依赖对象实例化——必须直接挂在类本身上，也就是 <code>static</code>。"
              },
              {
                label: "朴素方案 B：不要固定叫 main，默认从文件第 1 个方法开始跑",
                crash: "翻车现场：一旦同事重构代码、顺手把两个辅助方法挪到了文件最上面，整个线上程序的启动行为就会悄无声息地被调包！",
                lesson: "所以入口不能靠「行号位置」决定，必须是一个显式约定的名字和签名：<code>public static void main(String[] args)</code>。"
              }
            ]
          }
        },
        {
          no: "第三幕 · 破局设计",
          title: "五个词拼成一份给 JVM 的「启动护照」",
          body:
            "冲突解决后，那行看起来吓人的代码就变得极其合情合理了：外层 <code>public class Main</code> 划清文件与命名边界；里面的 <code>public</code> 向 JVM 开门，<code>static</code> 绕开「还没造对象」的死锁，<code>void</code> 交代跑完不返回值，<code>main(String[] args)</code> 既固定起点暗号、又把终端传进来的命令行参数原封不动递进程序。",
          payoff:
            "<strong>以后写这 5 行时，不必默背字母</strong>：脑子里按顺序过一遍「公开类容器 → 公开、无需对象、无返回、约定入口、接命令行参数」，手自然就写出来了。",
          extraQ: "历史彩蛋：Java 自己后来觉得对新手太重了吗？",
          extraA:
            "其实意识到了！在 2023–2025 年的 Java 21~25 预览特性（Compact Source Files）里，官方专门为入门教学尝试过允许省掉 <code>public class</code> 和 <code>String[] args</code>。但 DKU CS 201 课程、评测机（Gradescope）以及全球几乎所有既有 Java 工程依然采用标准完整签名，所以第一周彻底拆懂它依然最划算。"
        }
      ]
    }
  },

  /* ════════════════════════════════════════════════════════════
     专题 2：CS 201 · 数值类型、整数除法与「倒水式」类型转换
     ════════════════════════════════════════════════════════════ */
  "cs-types": {
    zoom: {
      intro:
        "用「焦距尺」随时切换精简骨架与完整原理，或者点击正文里带点线的英文原词，直接在原地看懂为什么 <code>7 / 2</code> 会丢小数、以及 <code>Widening</code> 和 <code>Explicit Casting</code> 的准确区别。",
      blocks: [
        {
          id: "z-t1",
          sec: "01 · 内存不是橡皮泥，而是固定容量的水杯",
          core:
            "Python 里的数字会自动伸缩，但 Java 要求在声明变量时就挑好一只固定大小的水杯——这叫 {{prim}}。最常用的四只杯子从小到大排成一列：<code>char</code>（2 字节）→ <code>int</code>（4 字节）→ <code>long</code>（8 字节）→ <code>double</code>（8 字节小数）。",
          expands: [
            {
              key: "prim",
              label: "Primitive Type（基本数据类型）",
              level: 2,
              tag: "完整讲义",
              body:
                "基本类型直接把数值塞在变量对应的内存格子里，追求极高的运算速度与确定的内存占用。例如 <code>int</code> 固定占 4 字节（32 位），能装大约 <code>-21亿</code> 到 <code>+21亿</code> 之间的整数；再大就得换 8 字节的 <code>long</code>，带小数就换 <code>double</code>。"
            }
          ]
        },
        {
          id: "z-t2",
          sec: "02 · 小杯倒大杯 vs 大杯倒小杯",
          core:
            "把小杯里的水倒进大杯（比如 <code>int → double</code>），不会洒出来，Java 会默默替你完成，这叫 {{wide}}；反过来把大杯倒进小杯（比如 <code>double → int</code>），小数会洒掉，这叫 {{narrow}}，编译器会拦住你，直到你亲手写上 {{cast}} 签字确认。",
          expands: [
            {
              key: "wide",
              label: "Widening Conversion（宽化转换 / 自动提升）",
              level: 2,
              tag: "完整讲义 · 精准术语",
              body:
                "不需要写任何括号！例如 <code>int x = 7; double d = x;</code> 会自动变成 <code>7.0</code>。就连 <code>char</code> 倒进 <code>int</code> 也是自动宽化——因为字符 <code>'a'</code> 在内存底层其实就是 2 字节的整数编码 <code>97</code>（Unicode/ASCII），倒进 4 字节的 <code>int</code> 绰绰有余。"
            },
            {
              key: "narrow",
              label: "Narrowing Conversion（窄化转换）",
              level: 3,
              tag: "追根究底",
              body:
                "千万不要把「自动提升」和「强转」混在一起全叫 Casting！英文里只有方向是从大到小、存在精度或范围损失风险的转换才叫 <strong>Narrowing Conversion</strong>，例如 <code>double → int</code>、<code>long → int</code> 或 <code>int → char</code>。"
            },
            {
              key: "cast",
              label: "Explicit Casting（显式强制类型转换）",
              level: 2,
              tag: "完整讲义",
              body:
                "写成 <code>int k = (int) 3.9;</code>。注意两点：① 它<strong>绝不四舍五入</strong>，而是直接砍掉小数部分（<code>3.9 → 3</code>，<code>-3.9 → -3</code>），想四舍五入请用 <code>Math.round(3.9)</code>；② <code>(int)</code> 的优先级高于 <code>+ - * /</code>，只紧紧贴着它右边的那一项，想截断整个表达式要加括号 <code>(int)(3.9 + 2.8)</code>。"
            }
          ]
        },
        {
          id: "z-t3",
          sec: "03 · 最经典的 Python 转 Java 陷阱：7 / 2",
          core:
            "写下 <code>double ratio = 7 / 2;</code> 时，最终存进去的竟然是 <code>3.0</code> 而不是 <code>3.5</code>。原因只有一个：Java 永远先算等号右边，而两个 <code>int</code> 相除会执行 {{trunc}}。",
          expands: [
            {
              key: "trunc",
              label: "Truncation toward zero（整数除法向零截断）",
              level: 2,
              tag: "完整讲义",
              body:
                "计算 <code>7 / 2</code> 时，等号右边完全看不见左边的 <code>double</code>。两个 <code>int</code> 相除直接砍掉小数得出 <code>3</code>，等算完后再自动宽化成 <code>3.0</code> 放进 <code>ratio</code>。想留住小数，必须在做除法前就把至少一边变成小数：<code>7 / 2.0</code> 或 <code>(double) 7 / 2</code>。<br>顺带对比：负数 <code>-7 / 2</code> 在 Java 里向零截断得 <code>-3</code>，而 Python 的 <code>-7 // 2</code> 向负无穷取整得 <code>-4</code>。"
            }
          ]
        }
      ],
      takeaways: [
        "小杯倒大杯叫 <strong>Widening Conversion</strong>（自动过）；大杯倒小杯叫 <strong>Narrowing Conversion</strong>，必须写 <strong>Explicit Casting</strong> <code>(type)</code>。",
        "<code>(int)</code> 和 <code>int / int</code> 都是直接向零砍小数（Truncation toward zero），绝不四舍五入。",
        "想让除法保留小数，在除之前就把至少一边变成 <code>double</code>（例如 <code>(double) a / b</code>）。"
      ]
    },

    clinic: {
      paperKind: "code",
      docTitle: "GradeCalc.java",
      docMeta: "CS 201 · 成绩计算小程序 · 藏着 3 处类型转换与优先级漏洞",
      warmIntro:
        "记住两把标尺：① 赋值语句<strong>先算等号右边，再往左边水杯倒</strong>；② 强转符 <code>(int)</code> 只紧贴它右边的单个操作数，而且直接砍小数不四舍五入。<br>现在请你批改这份成绩计算程序 <code>GradeCalc.java</code>，点击找出其中的 <strong>3 处问题行</strong>：",
      lines: [
        {
          no: 1,
          code: "int earned = 7, total = 2;",
          okNote: "声明并初始化两个 int 变量，完全正确。"
        },
        {
          no: 2,
          code: "double avg = earned / total;       // 期望得到 3.5",
          bug: {
            prompt: "左边已经是 double avg 了，为什么这行依然拿不到 3.5？",
            opts: [
              { text: "Java 的 / 运算符只能算整数，永远算不出小数", ok: false, why: "只要左右两边至少有一个是 <code>double</code>，<code>/</code> 就能精确算出小数！" },
              { text: "右边 earned / total 是两个 int 相除，先截断成了整数 3，再放进 double 变成 3.0", ok: true, why: "精准命中！必须先把一边转成 <code>double</code> 再除，写成 <code>(double) earned / total</code>。" }
            ],
            fix: "double avg = (double) earned / total; // 现在得到 3.5",
            note: "千万别手滑写成 <code>(double)(earned / total)</code>——括号会让整数除法先发生，还是 <code>3.0</code>。"
          }
        },
        {
          no: 3,
          code: "int bonus = (int) 3.9 + 2.8;       // 想把总分 6.7 截断成 6",
          bug: {
            prompt: "这行代码甚至过不了编译！问题出在哪个细节上？",
            opts: [
              { text: "(int) 优先级高于 +，只把 3.9 变成了 3；接着 3 + 2.8 得到 double 5.8，无法自动塞进 int bonus", ok: true, why: "太犀利了！强转符只紧贴右侧的 <code>3.9</code>，后面的 <code>+ 2.8</code> 又把整个结果升回 <code>double</code>，导致大杯倒小杯编译报错。" },
              { text: "3.9 会被四舍五入成 4，结果偏大变成 7", ok: false, why: "Java 的强转从不四舍五入，而且这行代码因为结果还是 <code>double</code>，连编译都过不了。" }
            ],
            fix: "int bonus = (int) (3.9 + 2.8);        // 先算 6.7，再整体截断为 6",
            note: "强转整个表达式时一定要套括号；如果是真要四舍五入，改用 <code>(int) Math.round(3.9 + 2.8)</code>。"
          }
        },
        {
          no: 4,
          code: "int code = 'A' + 1;                // 得到 66",
          okNote: "这一行完全正确！char（2B）参与加法会自动宽化为 int（4B），65 + 1 = 66。"
        },
        {
          no: 5,
          code: "char nextGrade = code;             // 想把 66 变回字符 'B'",
          bug: {
            prompt: "刚才 'A' 可以自动变成 int，为什么反过来把 int 放进 char 会编译报错？",
            opts: [
              { text: "因为 char 不能存数字，只能写单引号字母", ok: false, why: "<code>char</code> 底层就是 0~65535 的整数编号，只要强转就能存回字母 <code>'B'</code>。" },
              { text: "int（4 字节）比 char（2 字节）水杯大，属于 Narrowing Conversion，必须写 (char) 显式强转", ok: true, why: "完全准确！小杯 <code>char → int</code> 自动放行，大杯 <code>int → char</code> 必须亲手写 <code>(char) code</code> 签字确认。" }
            ],
            fix: "char nextGrade = (char) code;      // 显式强转回字符 'B'",
            note: "记住方向感：<code>char → int → long → double</code> 顺着走自动过，逆着走必须显式强转。"
          }
        }
      ],
      goldTitle: "订正后的满分 GradeCalc.java",
      goldCode: `int earned = 7, total = 2;
double avg = (double) earned / total; // 3.5
int bonus = (int) (3.9 + 2.8);        // 6
int code = 'A' + 1;                   // 66
char nextGrade = (char) code;         // 'B'`
    },

    story: {
      setting: "1996 年 6 月 4 日 · 法属圭亚那发射场（阿丽亚娜 5 型运载火箭首飞）",
      acts: [
        {
          no: "第一幕 · 现场冲突",
          title: "一次悄悄发生的「大杯倒小杯」，37 秒炸掉 3.7 亿美元",
          body:
            "1996 年，欧洲阿丽亚娜 5 型火箭点火升空仅 37 秒后剧烈偏航并自毁。事后调查震惊了整个软件工程界：罪魁祸首不是发动机，而是一行极其普通的数值转换——飞控代码把一个 <strong>64 位浮点数（火箭水平速度）直接硬塞进了 16 位有符号整数</strong>。速度值远远超出了 16 位整数的上限 32,767，触发了数据溢出，惯性导航系统瞬间宕机。",
          beat: {
            kind: "choice",
            prompt: "站在编程语言设计者的角度看这起事故：当程序员把一个更大或带小数的值赋给更小的数值变量时，语言最负责任的做法是什么？",
            opts: [
              { text: "悄悄把多余的小数或高位砍掉，不打扰程序员继续跑", ok: false, why: "悄无声息地丢精度或溢出，正是制造航天与金融灾难的温床！" },
              { text: "编译阶段直接报错拦截，除非程序员用显式强转（Explicit Casting）白纸黑字签下免责声明", ok: true, why: "这正是 Java 设计的初衷：小杯倒大杯（Widening）无损自动放行，大杯倒小杯（Narrowing）强制显式确认。" }
            ]
          }
        },
        {
          no: "第二幕 · 朴素方案翻车",
          title: "为什么 Java 不干脆像 Python 一样，把所有除法都变成小数？",
          body:
            "既然固定水杯这么容易踩坑，当年设计者为什么不让 <code>7 / 2</code> 直接等于 <code>3.5</code>？点击试试两种朴素替代方案，看工程上会付出什么代价：",
          beat: {
            kind: "try-naive",
            trials: [
              {
                label: "朴素方案 A：让 int / int 自动返回 double",
                crash: "翻车现场：写数组下标计算 int mid = (low + high) / 2; 或时间分秒换算时，到处都会突然变成 double，每写一次循环下标都要强转回 int，还引入浮点数舍入误差。",
                lesson: "Java 延续了 C 家族的规则：同类型运算保持同类型结果（<code>int / int → int</code>），想升精度由程序员主动把一边写成 <code>double</code>。"
              },
              {
                label: "朴素方案 B：所有数字统统用大整数 + 浮点对象存（像 Python）",
                crash: "翻车现场：每个数字都要在堆里包一层对象头、做动态类型检查，1990 年代的硬件跑实时图形或大型服务端吞吐量会暴跌数倍。",
                lesson: "Java 保留了轻量级的 <code>Primitive Types</code>（基本类型），用一点语法显式性，换取了接近硬件底层的执行速度与可预测的内存布局。"
              }
            ]
          }
        },
        {
          no: "第三幕 · 破局设计",
          title: "一张「单向水流图」管住全部数值转换",
          body:
            "理顺了背后的工程取舍，Java 的数值系统其实只有一条单向楼梯：<code>char → int → long → double</code>。顺着楼梯往上走（<strong>Widening Conversion</strong>），数据装得下，自动放行；逆着楼梯往下走（<strong>Narrowing Conversion</strong>），可能洒水丢精度，必须写 <code>(targetType)</code>（<strong>Explicit Casting</strong>）明确表态。",
          payoff:
            "<strong>写表达式时的两个下意识动作</strong>：① 看到整数相除问一句「我要小数吗？要就先把一边变 <code>double</code>」；② 写强转符时看清括号包住了谁。",
          extraQ: "历史彩蛋：Java 里整数溢出（比如 int 超过 21 亿）会报错吗？",
          extraA:
            "不会！和 <code>double → int</code> 会在编译期拦你不同，两个 <code>int</code> 相加超出 <code>2,147,483,647</code> 时，运行期不会报错，而是会像里程表一样<strong>直接绕回负数</strong>（<code>Integer.MAX_VALUE + 1 == -2147483648</code>）。所以在算法题里计算大数求和时，习惯早早用 <code>long</code> 接住结果。"
        }
      ]
    }
  },

  /* ════════════════════════════════════════════════════════════
     专题 3：MATH 206 · 样本空间与 Kolmogorov 三条公理
     ════════════════════════════════════════════════════════════ */
  "m206-axioms": {
    zoom: {
      intro:
        "数学阅读最怕「一口气吞下公理、推导和考试写法」。拖动顶部焦距，先用 1 分钟顺清「1 kg 泥板」直觉，再在需要的地方原地展开公理细节与 DKU 英文卷面标准。",
      blocks: [
        {
          id: "z-p1",
          sec: "01 · 先把「结果」和「事件」分清",
          core:
            "做一次随机试验（比如掷一颗 6 面骰子），把所有可能出现的结果排成清单 $S = \\{1, 2, 3, 4, 5, 6\\}$，这叫 {{sample}}。清单里单个点数 $2 \\in S$ 是 {{outcome}}，而你关心的任意一个子集（如偶数 $A = \\{2,4,6\\}$ 或单点 $\\{2\\}$）才叫 {{event}}。",
          expands: [
            {
              key: "sample",
              label: "Sample Space（样本空间 S）",
              level: 2,
              tag: "完整讲义",
              body:
                "样本空间 $S$ 可以是有限集合（掷骰子 $\\{1,2,3,4,5,6\\}$），也可以是可数无穷（一直抛硬币直到正面出现的次数 $\\{1,2,3,\\dots\\}$），甚至可以是连续区间（飞镖落点 $[0,1]$）。无论形态如何，它都代表「100% 穷尽所有可能结果的全集」。"
            },
            {
              key: "outcome",
              label: "Outcome（基本结果）",
              level: 3,
              tag: "追根究底",
              body:
                "写符号时注意区分归属与包含：$2 \\in S$（元素属于集合），而 $\\{2\\} \\subseteq S$（子集包含于集合）。概率函数 $P$ 的输入永远是<strong>事件（子集）</strong>，规范记作 $P(\\{2\\})$ 而不是孤零零的 $P(2)$。"
            },
            {
              key: "event",
              label: "Event（事件）",
              level: 2,
              tag: "完整讲义",
              body:
                "为什么要把事件定义成「子集」？因为只有把事件当成集合，我们才能用集合论的并集 $A \\cup B$（至少发生一个）、交集 $A \\cap B$（同时发生）和补集 $A^c$（不发生）去严密组合复杂事件。"
            }
          ]
        },
        {
          id: "z-p2",
          sec: "02 · 1 kg 泥板与三条底线公理",
          core:
            "把整张样本空间 $S$ 想成一块总重恰好 1 kg 的泥板，切下一块事件 $A$ 称得的重量就是 $P(A)$。1933 年数学家 Kolmogorov 指出，只要同时守住 {{ax1}}、{{ax2}} 和 {{ax3}} 这三条公理，整座概率论大厦就能由此推演出来。",
          expands: [
            {
              key: "ax1",
              label: "Axiom 1 · Nonnegativity（非负性）",
              level: 2,
              tag: "完整讲义 · 英文卷面必记",
              body:
                "对任意事件 $A \\subseteq S$，必有 $P(A) \\ge 0$。泥板切下来可以重 0 kg，但绝不可能称出负重量。在 DKU 英文证明题里，引用它时直接写 <code>by Nonnegativity</code>。"
            },
            {
              key: "ax2",
              label: "Axiom 2 · Normalization（归一化）",
              level: 2,
              tag: "完整讲义 · 英文卷面必记",
              body:
                "整块泥板总重恒为 1：$P(S) = 1$。不管怎么分，所有可能结果合在一起的概率必然是 100%。英文证明里引用时写 <code>by Normalization</code>。"
            },
            {
              key: "ax3",
              label: "Axiom 3 · Countable Additivity（可数可加性）",
              level: 2,
              tag: "完整讲义 · 最常失分的前提",
              body:
                "若一列事件 $A_1, A_2, \\dots$ <strong>两两互不相交（pairwise disjoint，即 $A_i \\cap A_j = \\emptyset$）</strong>，则 $P\\!\\left(\\bigcup_{i=1}^{\\infty} A_i\\right) = \\sum_{i=1}^{\\infty} P(A_i)$。<br>切记：把互不重叠的碎泥块拼起来，总重才等于重量之和；只要两块有重叠，直接相加就会把重叠部分算两遍！英文证明里引用时写 <code>by Additivity (since disjoint)</code>。"
            }
          ]
        },
        {
          id: "z-p3",
          sec: "03 · DKU 英文证明的核心动作：先拆成不相交的拼图",
          core:
            "遇到诸如「证明若 $A \\subseteq B$，则 $P(A) \\le P(B)$（Monotonicity）」的考题时，绝不能凭直觉写「$B$ 比 $A$ 大」。唯一标准的动作，是先做 {{decomp}}，再用英文一步步写出公理依据；就连看似显然的 {{empty0}} 也是靠同一招推出来的。",
          expands: [
            {
              key: "decomp",
              label: "Disjoint Decomposition（不相交拆分）",
              level: 2,
              tag: "完整讲义 · 满分英文示范",
              body:
                "把大块 $B$ 剪成互不重叠的两块：$B = A \\cup (B \\setminus A)$，其中 $A \\cap (B \\setminus A) = \\emptyset$。<br>① <code>By Additivity</code>, $P(B) = P(A) + P(B \\setminus A)$.<br>② <code>By Nonnegativity</code>, $P(B \\setminus A) \\ge 0$.<br>③ Hence $P(B) - P(A) = P(B \\setminus A) \\ge 0$, i.e., $P(A) \\le P(B)$. Q.E.D."
            },
            {
              key: "empty0",
              label: "为什么 P(∅) = 0 不用单独列成第 4 条公理？",
              level: 3,
              tag: "追根究底",
              body:
                "公理体系追求极简——凡是能从前三条推出来的，都不放进公理！写出 $S = S \\cup \\emptyset$ 且 $S \\cap \\emptyset = \\emptyset$（disjoint），<code>by Additivity</code> 得 $P(S) = P(S) + P(\\emptyset)$，两边消去 $P(S)$ 立刻推出 $P(\\emptyset) = 0$。"
            }
          ]
        }
      ],
      takeaways: [
        "事件是样本空间 $S$ 的子集（$\\{2\\} \\subseteq S$），不要与单个基本结果 $2 \\in S$ 混淆。",
        "三条公理英文原名务必写准：<strong>Nonnegativity</strong>、<strong>Normalization</strong>、<strong>Countable Additivity</strong>。",
        "DKU 英文证明全靠「先拆成 <code>disjoint</code> 并集 → 标明英文公理依据」拿满分。"
      ]
    },

    clinic: {
      paperKind: "math",
      docTitle: "MATH 206 · Quiz 1 Proof Draft",
      docMeta: "DKU 英文公理证明草稿 · 洁净卷面批改 · 共 3 处扣分点",
      warmIntro:
        "在 DKU 的 MATH 206 试卷里，公理证明题全程用<strong>英文</strong>评分。判卷老师盯得最紧的是三件事：① 符号区分清「元素 vs 事件子集」；② 调用 <code>Additivity</code> 前必须确认或构造出 <strong>disjoint（互不相交）</strong>；③ 每一步变形旁写明英文依据。<br>下面是一位同学提交的英文证明草稿（要证明单调性与并集不等式），请你拿起红笔，点出其中 <strong>3 处会被扣分的步骤</strong>：",
      lines: [
        {
          no: 1,
          code: "Let S = {1, 2, 3, 4, 5, 6} be the sample space of a fair die.",
          okNote: "样本空间定义清晰规范，表述地道。"
        },
        {
          no: 2,
          code: "Consider the outcome 2 ∈ S as an event, so P(2) = 1/6.",
          bug: {
            prompt: "第 2 步看起来很日常，为什么严谨的概率证明里会被画红圈？",
            opts: [
              { text: "公平骰子掷出 2 的概率不是 1/6", ok: false, why: "数值 1/6 没问题，毛病出在「元素 vs 子集」的数学定义混淆上。" },
              { text: "2 是单个基本结果（Outcome），事件（Event）必须是 S 的子集，应写成 {2} ⊆ S 与 P({2}) = 1/6", ok: true, why: "批改非常专业！概率函数 $P$ 只作用在事件（子集）上，打上花括号写成 $\\{2\\}$ 才能做后续的并交补运算。" }
            ],
            fix: "Consider the singleton event {2} ⊆ S, with P({2}) = 1/6.",
            note: "记住区分：$2 \\in S$ 是 Outcome，$\\{2\\} \\subseteq S$ 才是 Event。"
          }
        },
        {
          no: 3,
          code: "Claim: For any events A, B ⊆ S, P(A ∪ B) = P(A) + P(B) by Additivity.",
          bug: {
            prompt: "这一行几乎是 MATH 206 第一次小测最惨烈的失分点——错在哪里？",
            opts: [
              { text: "题目说的是「任意（any）」事件 A, B，并未保证它们互斥（disjoint），直接套 Additivity 会把交集 A ∩ B 算两遍！", ok: true, why: "一针见血！只有当 $A \\cap B = \\emptyset$ 时才能直接相加；一般情况必须先拆成互不相交的 $B$ 与 $A \\setminus (A \\cap B)$，得到容斥公式 $P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$。" },
              { text: "Additivity 只能用来加无穷多个事件，不能加两个事件", ok: false, why: "把 $A_3 = A_4 = \\dots = \\emptyset$ 代入可数可加即可得到有限可加，两个互斥事件完全可以用 Additivity。" }
            ],
            fix: "Write A ∪ B = B ∪ (A \\ (A ∩ B)) (disjoint); by Additivity, P(A ∪ B) = P(B) + P(A \\ (A ∩ B)) = P(A) + P(B) - P(A ∩ B).",
            note: "只要动笔写 <code>by Additivity</code>，先停一秒反问自己：我证明它们 <code>disjoint</code> 了吗？"
          }
        },
        {
          no: 4,
          code: "For Monotonicity (A ⊆ B): write B = A ∪ (B \\ A), which are disjoint.",
          okNote: "非常标准的 disjoint 拆分，给下一步套用 Additivity 铺平了道路！"
        },
        {
          no: 5,
          code: "Thus P(B) = P(A) + P(B \\ A) by Additivity. 因为非负性，所以 P(A) ≤ P(B).",
          bug: {
            prompt: "第 5 步的数学逻辑是对的，但在 DKU 正式考卷里会因为哪件事被扣分？",
            opts: [
              { text: "最后一步应该引用 Normalization 而不是 Nonnegativity", ok: false, why: "这里用「$P(B \\setminus A) \\ge 0$」确实是 Nonnegativity（非负性），方向没错。" },
              { text: "DKU 全英文课程考试不得夹杂中文理由，且应显式写出 P(B \\ A) ≥ 0 (by Nonnegativity)", ok: true, why: "太细心了！写出关键不等式 $P(B \\setminus A) \\ge 0$ 并标注英文依据 <code>by Nonnegativity</code>，既完整又符合 DKU 全英文阅卷要求。" }
            ],
            fix: "Thus P(B) = P(A) + P(B \\ A) by Additivity. Since P(B \\ A) ≥ 0 by Nonnegativity, we conclude P(A) ≤ P(B). Q.E.D.",
            note: "考试常用高频英文短语：<code>since disjoint</code> / <code>by Additivity</code> / <code>by Nonnegativity</code> / <code>by Normalization</code>。"
          }
        }
      ],
      goldTitle: "订正后的 DKU 满分英文证明（Monotonicity）",
      goldCode: `Theorem: If A ⊆ B, then P(A) ≤ P(B).

Proof:
1. Since A ⊆ B, decompose B = A ∪ (B \\ A), where A ∩ (B \\ A) = ∅ (disjoint).
2. By Additivity, P(B) = P(A) + P(B \\ A).
3. By Nonnegativity, P(B \\ A) ≥ 0.
4. Hence P(B) - P(A) = P(B \\ A) ≥ 0, which gives P(A) ≤ P(B).  Q.E.D.`
    },

    story: {
      setting: "1933 · 莫斯科（Andrey Kolmogorov 出版《概率论基础》）",
      acts: [
        {
          no: "第一幕 · 现场冲突",
          title: "为什么中学那句「想要的个数 ÷ 总个数」在大学失灵了？",
          body:
            "从 17 世纪 Pascal 和 Fermat 写信研究赌博分钱开始，大家算了两百多年概率，靠的几乎都是「等可能情形下，数一数有多少种有利结果，除以总结果数」。可到了 19 世纪末，数学家开始研究<strong>往圆盘上随机投飞镖</strong>、<strong>无穷次抛硬币</strong>、以及<strong>分子布朗运动</strong>——样本点一下子变成了无穷多个，根本没法「数个数」，甚至同一个几何题用不同画法算出了三个互相打架的答案（著名的 <strong>Bertrand's Paradox</strong>）。概率论眼看要变成一门说不清地基的玄学。",
          beat: {
            kind: "choice",
            prompt: "如果你是 1933 年的 Kolmogorov，想把掷骰子、不均匀硬币、无穷次抛掷和连续飞镖统统装进一套严谨的数学框架，你会怎么动手？",
            opts: [
              { text: "把每种随机实验都单独发明一套不同的概率定义", ok: false, why: "那样每遇到新物理现象就要重写所有定理，概率论永远没法统一。" },
              { text: "不管怎么算具体数值，先只规定任何合法概率规则必须守住的几条最小底线（公理）", ok: true, why: "天才的抽象！就像欧几里得用五条公理搭起几何学一样，Kolmogorov 用仅仅三条公理就统一了离散与连续概率。" }
            ]
          }
        },
        {
          no: "第二幕 · 朴素方案翻车",
          title: "如果当年少写半条公理，概率论会怎么崩塌？",
          body:
            "Kolmogorov 写下的三条公理短得惊人（Nonnegativity、Normalization、Countable Additivity）。但里面每一个限定词都踩过真实的大坑——点击试试两种「偷懒省略」方案：",
          beat: {
            kind: "try-naive",
            trials: [
              {
                label: "朴素方案 A：第 3 条只要求「有限个相加」（不要 Countable 无穷和）",
                crash: "翻车现场：算「一直抛硬币直到出现正面，停在偶数次的概率」时，需要把第 2 次、第 4 次、第 6 次……无穷多个互斥事件的概率加起来。没有可数可加性，无穷级数求和直接失去合法依据！",
                lesson: "所以第 3 条公理必须升级为 <strong>Countable Additivity（可数可加性）</strong>，才能撑起后续的几何分布、泊松分布与极限理论。"
              },
              {
                label: "朴素方案 B：去掉「两两互斥（disjoint）」前提，允许任意事件直接相加",
                crash: "翻车现场：掷一颗骰子，记 A = {2, 4, 6}（概率 0.5），B = {4, 5, 6}（概率 0.5），C = {1, 2, 4}（概率 0.5）。直接相加会算出 P(A ∪ B ∪ C) = 1.5 > 1，公理体系瞬间自我矛盾！",
                lesson: "所以「<strong>pairwise disjoint</strong>」不是多余的客套话，而是 Additivity 成立的生死前提。"
              }
            ]
          }
        },
        {
          no: "第三幕 · 破局设计",
          title: "三条公理立起「宪法」，后面所有公式都是它的推论",
          body:
            "1933 年《概率论基础》问世后，概率论正式成为现代数学的严谨分支：只要你的规则满足 <strong>Nonnegativity</strong>（$P(A) \\ge 0$）、<strong>Normalization</strong>（$P(S) = 1$）与 <strong>Countable Additivity</strong>（两两互斥时可数并等于求和），那么补集公式 $P(A^c)=1-P(A)$、单调性 $A \\subseteq B \\Rightarrow P(A) \\le P(B)$、容斥公式乃至大数定律，全都能从这三条底线严丝合缝地推出来。",
          payoff:
            "<strong>这也是为什么 MATH 206 第一周要先练公理证明</strong>：老师不是在故意考倒你，而是让你亲手体会——只靠这 3 条极简公理 + <code>disjoint</code> 拆分，竟然能不靠任何「数个数」就推导出所有概率性质。",
          extraQ: "历史彩蛋：连续飞镖落在某一个精确单点的概率是 0，这违反公理吗？",
          extraA:
            "完全不违反！一条线段上有<strong>不可数无穷（uncountably many）</strong>个点，而第 3 条公理只对<strong>可数无穷（countable）</strong>个互斥事件成立。所以每个单点概率都是 0，但整条线段的总概率依然可以是 1——这正是 Kolmogorov 精准写下 <em>Countable</em> Additivity 而不是 <em>Arbitrary</em> Additivity 的精妙之处！"
        }
      ]
    }
  }
};
