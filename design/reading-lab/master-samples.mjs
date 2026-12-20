/* ============================================================
   Learn · 新一代学案融合态终版样板数据（Unified Master Samples）
   设计宪法：
     1. 一课只讲清 1 个核心概念（15–20 分钟可从容消化）
     2. 单一舒服顺读默认态 + 克制行内原词夹注（每段 ≤ 2 处）+ 按需追根究底抽屉
     3. 弹性配置互动，服务理解而非堆砌；篇尾用红笔诊疗室升级替代传统避坑清单
     4. 零 AI 教辅腔 · DKU 英文原词精准锚定 · 数学卷面绝不用代码块
   ============================================================ */

export const MASTER_LESSONS = [
  /* ════════════════════════════════════════════════════════════
     样板 1：CS 201 · §1.1 为什么 Java 打印一行字，要套五层外壳？
     ════════════════════════════════════════════════════════════ */
  {
    id: "cs-main",
    course: "CS 201",
    sectionTag: "W1 · §1.1 · 15 分钟 · 单概念精读",
    title: "为什么 Java 打印一行字，要套五层外壳？",
    titleEn: "Anatomy of Your First Java Program: class & main(String[] args)",
    summaryPoints: [
      "<code>public class Main</code> 是强制代码容器，且文件名必须与它一字不差（<code>Main.java</code>）。",
      "<code>static</code> 是因为程序启动那一微秒内存里还没有任何对象，JVM 只能直接调类本身的方法。",
      "<code>void</code> 声明不返回值，<code>String[] args</code> 接住终端命令行参数（等价于 Python 的 <code>sys.argv[1:]</code>）。"
    ],
    sections: [
      {
        id: "sec-why",
        no: "01 · 先懂动机",
        heading: "从 Python 过来，为什么不能第 1 行直接 print？",
        paragraphs: [
          {
            text: "在 Python 里，让电脑说出第一句话只要一行 <code>print(\"Hello\")</code>。但你刚打开 Java，老师就让你先敲 5 行陌生的英文，还说「先照抄，以后就懂了」。如果你觉得不搞懂每个词为什么在这儿就根本背不下来——这非常正常，我们现在就把它彻底拆透。",
            glosses: []
          },
          {
            text: "1995 年 Sun 公司设计 Java 时，瞄准的不是几十行的随手脚本，而是几十甚至上百人一起维护的大型软件工程。为了防止大家随手写的变量和函数互相重名撞车、也为了在运行前提前排查语法和类型错误，Java 确立了两条底线规矩：一切代码必须放进 {{oop}} 里，且每个变量和函数在运行前都要接受 {{staticType}} 体检。",
            glosses: [
              {
                key: "oop",
                inline: "类（class）",
                label: "class（类）：把代码按主题装进独立隔间",
                body: "在 Python 里，你可以像把零散便签摊在桌面上一样，直接在文件第 1 行写 <code>print()</code>。但如果一个大项目有几万行代码、几十个人同时改，散落在外的变量和函数很快就会重名打架。<br>Java 的做法是<strong>取消“散装代码”</strong>：你必须先建一个带名字的独立隔间——也就是 <code>class</code>（比如 <code>class Main { ... }</code>），把相关的数据和函数统统装进它的花括号里。第 1 周你只需要把 <code>class</code> 理解成「装一组相关函数的代码文件夹」；到了第 2 周讲面向对象时，它会进一步升级成「用来批量制造对象（<code>new</code>）的图纸」。"
              },
              {
                key: "staticType",
                inline: "静态类型（Static Typing）",
                label: "Static Typing（运行前先做全盘体检）",
                body: "Python 是「边跑边看」：只有真正执行到那一行，才检查变量里装的是数字还是文字；而 Java 是「先体检再上场」——点击运行前，编译器 <code>javac</code> 会先把整份代码从头到尾扫描一遍，只要发现少分号、拼错变量名、漏写返回类型，或者把文字硬塞进整数变量，就会在编译阶段直接拦下来报错，不让带病程序上线。"
              }
            ]
          }
        ],
        curiosities: [
          {
            q: "追根究底：为什么只要写了 public class Main，文件名就必须一字不差叫 Main.java？",
            a: "把一个大项目想象成一座放着 50 个代码文件的图书馆。假设你在 <code>Order.java</code> 里写了一句代码，需要用到另一个文件里的公开类 <code>Student</code>。<br>编译器 <code>javac</code> 读到这里时，得立刻找到 <code>Student</code> 的源码在哪。如果允许大家随便给文件起名（比如把 <code>Student</code> 藏在 <code>MyTest2.java</code> 里），编译器每次遇到一个新类名，就得把全项目 50 个文件从头翻一遍，编译速度会慢得离谱，人也根本找不到代码在哪。<br>所以 Java 定了一条简单粗暴的“图书编目规矩”：<strong>凡是声明为 <code>public</code>（打算给别的类调用）的类，它所在的文件名必须和类名完全一致（区分大小写）</strong>——这样只要看到类名 <code>Main</code>，编译器和程序员都能直接去翻 <code>Main.java</code>，一步到位。顺便一提，如果一个文件里不写 <code>public</code>，文件名倒是可以不同，但 CS 201 的作业和考试里，入口类一律要求写成 <code>public class</code> 并与文件名对齐。"
          }
        ]
      },
      {
        id: "sec-workbench",
        no: "02 · 动手拆清每个词",
        heading: "把这 5 行代码放在工作台上：逐词解剖、对比 Python、亲手改坏它",
        paragraphs: [
          {
            text: "上面说的 <code>public class Main</code> 只是最外层的“盒子”；真正告诉电脑「程序启动后从哪一行开始跑」的，是盒子里面那句长得最吓人的 <code>public static void main(String[] args)</code>——在 Java 里，我们把这个方法叫做<strong>入口方法（Entry Point Method）</strong>。不要死背这串英文字母，先点下面工作台里你最眼生的词（推荐先点 {{staticHint}}），再去「删词看报错」里亲手把它改坏看看。",
            glosses: [
              {
                key: "staticHint",
                inline: "static",
                isCode: true,
                label: "为什么 static 是初学者最该先懂的词？",
                body: "普通方法属于某一个具体对象（比如你得先 <code>new Dog()</code> 造出这只狗，才能让这只狗去叫）。但程序刚刚启动的那一微秒，<strong>内存里一个对象都还没来得及造出来</strong>！加上 <code>static</code>，意思就是「直接挂在 <code>Main</code> 图纸本身上，不用先 <code>new</code> 对象就能立刻运行」。"
              }
            ]
          }
        ],
        widget: {
          kind: "code-workbench",
          kicker: "交互代码工作台 · Code Dissector & Breaker",
          heading: "拆透 Main.java 的每一块零件",
          hint: "切换上方视图：逐词看职责、对照 Python 隐藏层，或者亲手删掉一个词看真实报错。",
          pyVsJava: {
            py: `# Python：平时藏起来的等价结构
import sys

def main():
  print("Hello, DKU!")

if __name__ == "__main__":
  main()`,
            java: `// Java：所有工程边界全部显式写出
public class Main {
  public static void main(String[] args) {
    System.out.println("Hello, DKU!");
  }
}`,
            bridge:
              "Python 写大项目时同样有 <code>if __name__ == \"__main__\":</code>（程序入口）和 <code>sys.argv</code>（命令行参数），只是平时写短脚本时帮你藏起来了；Java 则是从第 1 天就把这套完整的工程骨架摊在桌面上。"
          },
          tokens: [
            {
              id: "t-pub1",
              code: "public",
              line: 1,
              role: "访问权限 · Access Modifier",
              short: "对外公开，允许外部启动器访问这个类。",
              why: "运行程序的是外部的 Java 虚拟机（JVM），不是这个文件自己。标明 <code>public</code> 表示大门对外开放。",
              python: "Python 默认所有模块顶层定义都是公开的，没有强制权限关键字。",
              depth: "第 2 周讲封装（Encapsulation）时，你会学到与它相对的 <code>private</code>（把内部数据锁在类里面防外部乱改）。"
            },
            {
              id: "t-cls",
              code: "class Main",
              line: 1,
              role: "类容器 · Class Declaration",
              short: "声明名叫 Main 的代码容器，且文件必须叫 Main.java。",
              why: "Java 强制所有代码住进 <code>class</code> 花括号里；类名与文件名严格同名（区分大小写），方便 <code>javac</code> 按名定位。",
              python: "Python 允许直接把语句写在文件顶层，不要求套 <code>class</code>。",
              depth: "如果把类名改成 <code>Hello</code> 但文件名还是 <code>Main.java</code>，<code>javac</code> 会在编译阶段直接报错拒绝通过。"
            },
            {
              id: "t-pub2",
              code: "public",
              line: 2,
              role: "方法可见性 · Public Entry",
              short: "允许类外部的 JVM 调用这个入口方法。",
              why: "就算外层类是 <code>public</code>，里面的方法也能单独设权限。如果 <code>main</code> 写成 <code>private</code>，JVM 站在类外面敲不开门，会直接拒绝启动。",
              python: "Python 函数默认外部可调，无需写 <code>public</code>。"
            },
            {
              id: "t-static",
              code: "static",
              line: 2,
              role: "静态修饰 · Belongs to the Class",
              short: "挂在类本身上，不用先 new 出对象就能直接跑。",
              why: "程序启动那一微秒，内存里还没有任何 <code>Main</code> 对象实例。如果要求 JVM 先帮你 <code>new Main()</code>，万一构造函数需要传参，JVM 根本猜不出来——所以入口必须加 <code>static</code> 绕开实例化。",
              python: "类似 Python 模块级函数，或类里的 <code>@staticmethod</code>。",
              depth: "第 1 周你写的辅助函数（如 <code>add</code>、<code>isPrime</code>）都会带 <code>static</code>，好让 <code>main</code> 直接调用；第 2 周开始造真实对象后，实例方法就会去掉 <code>static</code>。"
            },
            {
              id: "t-void",
              code: "void",
              line: 2,
              role: "返回类型 · Return Type",
              short: "向编译器交代：这个方法跑完不返回任何数值。",
              why: "Java 要求每个方法在名字前明明白白写清返回类型（例如返回整数写 <code>int</code>）。<code>main</code> 跑完程序就退出了，不交回计算结果，所以用 <code>void</code>（空的）占位。",
              python: "Python 不写 <code>return</code> 时悄悄返回 <code>None</code>，不用在函数头声明。"
            },
            {
              id: "t-main",
              code: "main",
              line: 2,
              role: "约定入口名 · Entry Point Name",
              short: "JVM 写死认准的起点暗号（不是语言关键字）。",
              why: "不能靠“文件第 1 个方法”当入口——否则同事重构调换一下函数顺序，整个程序的启动行为就被调包了。所以全行业固定认准 <code>main</code>。",
              python: "类似 Python 的 <code>if __name__ == \"__main__\":</code>。"
            },
            {
              id: "t-args",
              code: "String[] args",
              line: 2,
              role: "命令行参数 · Command-Line Arguments",
              short: "字符串数组，用来接住你在终端启动程序时顺手传进来的文字。",
              why: "例如终端敲 <code>java Main alice 2026</code>，JVM 就把 <code>\"alice\"</code> 和 <code>\"2026\"</code> 装进 <code>args</code>（<code>args[0]</code> 是 <code>\"alice\"</code>）。哪怕什么都不传，括号里也必须留出 <code>String[]</code> 这个接口位，JVM 才认得出这是标准入口。",
              python: "完全对应 Python 的 <code>sys.argv[1:]</code>。顺便一提，变量名 <code>args</code> 改成 <code>input</code> 也能跑，但类型 <code>String[]</code> 不能动。"
            },
            {
              id: "t-print",
              code: "System.out.println(...)",
              line: 3,
              role: "标准输出 · Standard Output",
              short: "调用「系统类 → 控制台输出通道 → 打印并换行」。",
              why: "拆成三段就不像咒语了：<code>System</code>（系统工具）→ <code>out</code>（屏幕输出流）→ <code>println</code>（print line，打印并换行；不想换行就用 <code>print</code>）。末尾别忘分号 <code>;</code>。",
              python: "对应 Python 的 <code>print(...)</code>。"
            }
          ],
          breakerPieces: [
            { code: "public", stage: "运行期报错（JVM）", err: "Error: Main method not found in class Main", explain: "改成非 public 后，JVM 站在类外面看不到这个方法，直接拒绝启动。" },
            { code: "static", stage: "运行期报错（JVM）", err: "Error: Main method is not static in class Main", explain: "语法合法所以能过 <code>javac</code> 编译，但启动瞬间内存里还没有对象实例，JVM 无法调用非静态入口。" },
            { code: "void", stage: "编译期报错（javac）", err: "error: invalid method declaration; return type required", explain: "Java 强要求每个方法显式声明返回类型，哪怕什么都不返回也必须写 <code>void</code>。" },
            { code: "String[] args", stage: "运行期找不到入口（JVM）", err: "Error: Main method not found, please define as: public static void main(String[] args)", explain: "没有 <code>String[]</code> 参数位时，JVM 认为它只是个叫 main 的普通方法，不是启动入口。" }
          ]
        },
        curiosities: [
          {
            q: "追根究底：如果我在 class Main 里写了两个方法，把入口方法 main 挪到文件最底端，Java 会先跑谁？",
            a: "依然先跑 <code>main</code>！在 Python 脚本里，解释器默认按行号从第 1 行一路往下执行；但在 Java 里，一个类常常包含十几个互相调用的方法，JVM 启动时根本不看谁写在上面，而是直接扫描整个类，专门认准签名完全匹配的 <code>public static void main(String[] args)</code> 作为起点。比如你把辅助方法 <code>greet()</code> 写在文件第 2 行、把 <code>main</code> 写在文件第 50 行，程序依然从第 50 行的 <code>main</code> 开始执行，只有 <code>main</code> 里主动喊了 <code>greet()</code>，上面那段代码才会被运行。"
          },
          {
            q: "历史彩蛋：Java 自己后来觉得这 5 行对新手太重了吗？",
            a: "其实意识到了！Java 21~25 专门为入门教学探索过简化写法（Compact Source Files），允许先省掉 <code>public class</code> 和 <code>String[] args</code>。但 DKU CS 201 的课程作业、Gradescope 评测机以及全球主流工程代码依然使用标准完整签名，所以第一周彻底拆懂它依然最划算。"
          },
          {
            q: "给第 1 周划一条轻松边界：现在哪些必须透彻，哪些可以放心留到第 2 周？",
            a: "<strong>现在就该吃透的：</strong><code>class</code> 是代码容器且与文件名一致；<code>void</code> 无返回值；<code>System.out.println</code> 打印换行；普通语句末尾写分号 <code>;</code>。<br><strong>知道大意、第 2 周会彻底贯通的：</strong><code>public / private</code> 封装权限和 <code>static</code> vs 实例对象的完整内存模型。"
          }
        ]
      },
      {
        id: "sec-clinic",
        no: "03 · 当一回助教收尾检验",
        heading: "红笔诊疗室：批改一份刚从 Python 转过来的 Lab01.java",
        paragraphs: [
          {
            text: "光看懂还不够——换你拿起红笔当一回 CS 201 助教。下面这份提交代码混着正常语句和 <strong>3 处会让编译或运行失败的真实毛病</strong>，直接点击行内语句落笔诊断；全部改完还能一键切换「纯净满分卷」或「重置批改」。",
            glosses: []
          }
        ],
        clinic: {
          paperKind: "code",
          docTitle: "Lab01.java",
          docMeta: "CS 201 · 第 1 周初次提交代码 · 共 3 处隐患",
          lines: [
            {
              no: 1,
              code: "public class Hello {",
              bug: {
                prompt: "文件名叫 Lab01.java，但第 1 行写了 public class Hello，会出什么问题？",
                opts: [
                  { text: "没问题，文件名和类名可以随便起不同的名字", ok: false, why: "普通非 public 类可以，但带了 <code>public</code> 时，Java 强制要求类名和文件名严格同名。" },
                  { text: "javac 编译直接报错：public 类名必须和文件名 Lab01.java 一字不差", ok: true, why: "揪得真准！<code>javac</code> 会立刻报 <code>class Hello is public, should be declared in a file named Hello.java</code>。" }
                ],
                fix: "public class Lab01 {",
                note: "记住「文件名 = public 类名 + .java」，且区分大小写。"
              }
            },
            {
              no: 2,
              code: "    public void main(String[] input) {",
              bug: {
                prompt: "第 2 行看起来很像入口签名，真正的致命缺漏在哪里？（留意 input 和 static）",
                opts: [
                  { text: "参数名写成了 input，必须严格写成 args 才能运行", ok: false, why: "其实 <code>input</code> 完全合法！<code>args</code> 只是习惯变量名，真正决定签名的是类型 <code>String[]</code>。" },
                  { text: "漏掉了 static！程序启动时还没有对象实例，JVM 无法调用非静态的 main", ok: true, why: "非常敏锐！它能骗过编译，但运行时 JVM 会立刻报 <code>Main method is not static</code> 拒绝启动。" }
                ],
                fix: "    public static void main(String[] input) {",
                note: "参数名 <code>input</code> 或 <code>args</code> 都合法，但 <code>public static void main(String[] ...)</code> 缺一不可。"
              }
            },
            {
              no: 3,
              code: "        int count = 3;",
              okNote: "这一行完全规范：声明整数变量 count 并以分号收尾。"
            },
            {
              no: 4,
              code: "        System.out.println(\"Hello, DKU! \" + count)",
              bug: {
                prompt: "从 Python 转过来的同学最容易在第 4 行犯什么老毛病？",
                opts: [
                  { text: "不能把字符串和 int 用 + 拼在一起", ok: false, why: "Java 里字符串与数字用 <code>+</code> 拼接会自动把数字转成文字，完全合法。" },
                  { text: "行尾漏掉了分号 ;，Java 不靠换行断句，javac 会直接报语法错误", ok: true, why: "一眼看穿！Java 靠分号 <code>;</code> 结束语句，漏了会报 <code>error: ';' expected</code>。" }
                ],
                fix: "        System.out.println(\"Hello, DKU! \" + count);",
                note: "花括号 <code>{ }</code> 后不加分号，但普通执行语句末尾必须带 <code>;</code>。"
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
              okNote: "闭合整个类的右花括号，文件结构完整。"
            }
          ],
          goldTitle: "订正后的满分 Lab01.java",
          goldCode: `public class Lab01 {
    public static void main(String[] args) {
        int count = 3;
        System.out.println("Hello, DKU! " + count);
    }
}`
        }
      }
    ]
  },

  /* ════════════════════════════════════════════════════════════
     样板 2：MATH 206 · §1.1 样本空间与 Kolmogorov 三条公理
     ════════════════════════════════════════════════════════════ */
  {
    id: "m206-axioms",
    course: "MATH 206",
    sectionTag: "W1 · §1.1 · 20 分钟 · 单概念精读",
    title: "概率到底是怎么定义的？样本空间与三条公理",
    titleEn: "Sample Space & Kolmogorov's Three Axioms of Probability",
    summaryPoints: [
      "事件必须是样本空间 $S$ 的子集（$\\{2\\} \\subseteq S$），不要与单个基本结果 $2 \\in S$ 混淆。",
      "三条公理英文原名必记准确：<strong>Nonnegativity</strong>、<strong>Normalization</strong>、<strong>Countable Additivity</strong>。",
      "DKU 全英文公理证明的核心动作：先构造 <code>disjoint</code> 拆分，再每步用英文写清依据（如 <code>by Additivity</code>）。"
    ],
    sections: [
      {
        id: "sec-origin",
        no: "01 · 为什么中学定义在大学失灵了",
        heading: "从「数个数」到 1933 年的 1 kg 泥板",
        paragraphs: [
          {
            text: "中学算概率很直观：「想要的个数 ÷ 总个数」。但如果硬币不均匀、或者往圆盘上随机投飞镖（落点有无穷多个，根本没法数个数），甚至出现同一道几何题用三种画法算出三个不同答案（著名的 <strong>Bertrand's Paradox</strong>），这套土办法就彻底失灵了。",
            glosses: []
          },
          {
            text: "1933 年，数学家 Kolmogorov 换了一种极简的思路：先列出试验所有可能结果构成 {{sample}}，把你关心的任意子集叫做 {{event}}。然后把整张 $S$ 想成一块总重恰好 1 kg 的泥板——不管你在掷骰子还是投飞镖，只要给每块事件称重 $P(A)$ 的规则守住三条底线公理，整座概率论大厦就能由此推演出来。",
            glosses: [
              {
                key: "sample",
                inline: "Sample Space（样本空间 S）",
                label: "Sample Space（样本空间）",
                body: "穷尽所有可能结果的全集。它可以是有限的（掷骰子 $S = \\{1,2,3,4,5,6\\}$），也可以是可数无穷（一直抛硬币直到出现正面所需的次数 $\\{1,2,3,\\dots\\}$），甚至可以是连续区间（飞镖落点 $[0, 1]$）。"
              },
              {
                key: "event",
                inline: "Event（事件）与 Outcome 的区别",
                label: "Event（子集）vs Outcome（单个结果）",
                body: "单个点数 $2 \\in S$ 叫做 <strong>Outcome（基本结果）</strong>；而事件必须是 $S$ 的<strong>子集</strong>（Subset），哪怕只含点数 2，也要打上花括号写成 $\\{2\\} \\subseteq S$。因为后面要做并集 $\\cup$、交集 $\\cap$、补集 $A^c$，集合运算只能作用在子集上，所以概率函数 $P$ 吃进去的永远是事件（如 $P(\\{2\\})$）。"
              }
            ]
          }
        ]
      },
      {
        id: "sec-axioms",
        no: "02 · 三条底线与「偷懒试演」",
        heading: "Kolmogorov's Three Axioms：少写半个前提会怎么崩塌？",
        paragraphs: [
          {
            text: "三条公理短得惊人，但每一个限定词都踩过真实的数学大坑——尤其是第三条里的 {{disjoint}}。先浏览下方三条公理的英文原名与式子，再点击「偷懒省略试演」看看少掉任何一块前提会发生什么。",
            glosses: [
              {
                key: "disjoint",
                inline: "pairwise disjoint（两两互不相交）",
                label: "Pairwise Disjoint / Mutually Exclusive",
                body: "意思是这列事件中任意两个都没有公共结果：$A_i \\cap A_j = \\emptyset \\ (i \\neq j)$。用泥板比喻：只有互不重叠的碎泥块拼在一起，总重才等于各块重量之和；一旦有重叠，直接相加就会把重叠区算两遍。"
              }
            ]
          }
        ],
        widget: {
          kind: "axioms-and-naive",
          axioms: [
            { en: "Axiom 1 · Nonnegativity", zh: "非负性", math: "P(A) \\ge 0", desc: "任何事件的概率都不能是负数。" },
            { en: "Axiom 2 · Normalization", zh: "归一化", math: "P(S) = 1", desc: "全部可能结果合在一起，总概率恒为 1。" },
            {
              en: "Axiom 3 · Countable Additivity",
              zh: "可数可加性",
              math: "P\\!\\left(\\bigcup_{i=1}^{\\infty} A_i\\right) = \\sum_{i=1}^{\\infty} P(A_i)",
              desc: "前提：A₁, A₂, … 两两互不相交（pairwise disjoint）。"
            }
          ],
          trials: [
            {
              label: "如果偷懒把第 3 条改成「只管有限个相加」（不要 Countable 无穷和）",
              crash: "翻车现场：算「一直抛硬币直到第一次出现正面，停在偶数次的概率」时，需要把第 2、4、6… 次这无穷多个互斥事件加起来。没有可数可加性，无穷级数求和直接失去合法依据！",
              lesson: "必须升级为 <strong>Countable Additivity</strong>，才能撑起几何分布、泊松分布与极限理论。"
            },
            {
              label: "如果偷懒去掉「pairwise disjoint」前提，允许任意事件直接相加",
              crash: "翻车现场：掷骰子取 A = {2,4,6}（0.5）、B = {4,5,6}（0.5）、C = {1,2,4}（0.5），直接相加会算出 P(A ∪ B ∪ C) = 1.5 > 1，公理体系瞬间自我矛盾！",
              lesson: "所以「先检查或拆成 <code>disjoint</code>」是动笔用 Additivity 前的生死前提。"
            }
          ]
        },
        curiosities: [
          {
            q: "追根究底：那 P(∅) = 0 为什么没有被单独列成第 4 条公理？",
            a: "因为公理越少越美——能从前三条推出来的就不算公理！两行英文即可证明：<br>Since $S = S \\cup \\emptyset$ and $S \\cap \\emptyset = \\emptyset$ (disjoint), <strong>by Additivity</strong>, $P(S) = P(S) + P(\\emptyset)$. Subtracting $P(S)$ from both sides yields $P(\\emptyset) = 0$."
          },
          {
            q: "历史彩蛋：连续飞镖落在某一个精确单点的概率是 0，这违反可加性吗？",
            a: "完全不违反！线段 $[0, 1]$ 上有<strong>不可数无穷（uncountably many）</strong>个点，而第 3 条公理只对<strong>可数无穷（countable）</strong>个互斥事件成立。因此每个单点概率都是 0，但整条线段的总概率依然是 1——这正是 Kolmogorov 精准写下 <em>Countable</em> Additivity 的精妙之处。"
          }
        ]
      },
      {
        id: "sec-proof",
        no: "03 · DKU 英文卷面实战",
        heading: "只靠三条公理，怎么写出满分英文证明？",
        paragraphs: [
          {
            text: "在 DKU 的 MATH 206 考卷中，公理证明题全程以<strong>英文</strong>评分。下面以经典例题 <em>Monotonicity</em>（若 $A \\subseteq B$，则 $P(A) \\le P(B)$）为例，点击右侧的英文依据标签，看每一步为什么能拿满分。",
            glosses: []
          }
        ],
        widget: {
          kind: "proof-inspector",
          kicker: "DKU 英文考卷示范 · Proof Justification Inspector",
          heading: "点击任意英文公理标签，看它背后的得分点",
          problem: "Prove that if $A \\subseteq B$, then $P(A) \\le P(B)$ (Monotonicity).",
          steps: [
            {
              step: "Step 1",
              text: "Since $A \\subseteq B$, we decompose $B = A \\cup (B \\setminus A)$, where $A \\cap (B \\setminus A) = \\emptyset$.",
              tag: "disjoint decomposition",
              key: "disjoint",
              note: "<strong>第一步为什么要先拆成 disjoint？</strong> Additivity 只在集合互不相交时才成立。这里 $B \\setminus A$ 表示「在 $B$ 里但不在 $A$ 里的那一块」，与 $A$ 天然零重叠，是下一步调用公理的通行证。"
            },
            {
              step: "Step 2",
              text: "Therefore, $P(B) = P(A) + P(B \\setminus A)$.",
              tag: "by Additivity",
              key: "add",
              note: "<strong>为什么写 by Additivity？</strong> 上一步已经写明 $A$ 与 $B \\setminus A$ 互不相交（disjoint），这里合法调用 Axiom 3（可数可加的有限特例），把并集的概率拆成两项之和。"
            },
            {
              step: "Step 3",
              text: "Since $P(B \\setminus A) \\ge 0$, we obtain $P(B) - P(A) \\ge 0$, i.e. $P(A) \\le P(B)$.",
              tag: "by Nonnegativity",
              key: "nonneg",
              note: "<strong>为什么最后写 by Nonnegativity？</strong> 由 Axiom 1 知任意事件 $B \\setminus A$ 的概率非负。显式写出 $P(B \\setminus A) \\ge 0$ 并标注英文依据，逻辑闭环、一分不扣。"
            }
          ]
        }
      },
      {
        id: "sec-math-clinic",
        no: "04 · 助教红笔诊疗室",
        heading: "拿起红笔，揪出 DKU 英文证明草稿里的 3 处扣分点",
        paragraphs: [
          {
            text: "看懂标准示范后，来批改一份真实的 MATH 206 小测草稿——直接点击每一步判断哪里会被扣分，批完可切「纯净满分卷」对照。",
            glosses: []
          }
        ],
        clinic: {
          paperKind: "math",
          docTitle: "MATH 206 · Quiz 1 Proof Draft",
          docMeta: "DKU 英文公理证明草稿 · 洁净卷面批改 · 共 3 处扣分点",
          lines: [
            {
              no: 1,
              code: "Let $S = \\{1, 2, 3, 4, 5, 6\\}$ be the sample space of a fair die.",
              okNote: "样本空间定义清晰规范，英文表述地道。"
            },
            {
              no: 2,
              code: "Consider the outcome $2 \\in S$ as an event, so $P(2) = 1/6$.",
              bug: {
                prompt: "第 2 步看起来很日常，为什么严谨的概率证明里会被画红圈？",
                opts: [
                  { text: "公平骰子掷出 2 的概率不是 1/6", ok: false, why: "数值没问题，毛病出在「元素 vs 子集」的数学定义混淆上。" },
                  { text: "2 是基本结果（Outcome），事件（Event）必须是 S 的子集，应写成 {2} ⊆ S 与 P({2}) = 1/6", ok: true, why: "批改非常专业！概率函数 $P$ 只作用在事件（子集）上，写成 $\\{2\\}$ 才能合法参与并交补运算。" }
                ],
                fix: "Consider the singleton event $\\{2\\} \\subseteq S$, with $P(\\{2\\}) = 1/6$.",
                note: "记住区分：$2 \\in S$ 是 Outcome，$\\{2\\} \\subseteq S$ 才是 Event。"
              }
            },
            {
              no: 3,
              code: "Claim: For any events $A, B \\subseteq S$, $P(A \\cup B) = P(A) + P(B)$ by Additivity.",
              bug: {
                prompt: "这一行几乎是 MATH 206 第一次小测最惨烈的失分点——错在哪里？",
                opts: [
                  { text: "题目说的是「任意（any）」事件 A, B，并未保证互斥（disjoint），直接套 Additivity 会把交集算两遍", ok: true, why: "一针见血！一般情况必须先拆成互不相交的 $B$ 与 $A \\setminus (A \\cap B)$，得到容斥公式 $P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$。" },
                  { text: "Additivity 只能用来加无穷多个事件，不能加两个事件", ok: false, why: "取 $A_3 = A_4 = \\dots = \\emptyset$ 即可得到有限可加，两个互斥事件完全适用 Additivity。" }
                ],
                fix: "Write $A \\cup B = B \\cup (A \\setminus (A \\cap B))$ (disjoint); by Additivity, $P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$.",
                note: "只要动笔写 <code>by Additivity</code>，先停一秒反问：我证明它们 <code>disjoint</code> 了吗？"
              }
            },
            {
              no: 4,
              code: "For Monotonicity ($A \\subseteq B$): write $B = A \\cup (B \\setminus A)$, which are disjoint.",
              okNote: "非常标准的 disjoint 拆分，给下一步调用 Additivity 铺平了道路。"
            },
            {
              no: 5,
              code: "Thus $P(B) = P(A) + P(B \\setminus A)$ by Additivity. 因为非负性，所以 $P(A) \\le P(B)$.",
              bug: {
                prompt: "第 5 步的数学逻辑是对的，但在 DKU 正式考卷里会因为哪件事被扣分？",
                opts: [
                  { text: "最后一步应该引用 Normalization 而不是 Nonnegativity", ok: false, why: "这里用 $P(B \\setminus A) \\ge 0$ 确实是 Nonnegativity，方向没错。" },
                  { text: "DKU 全英文考试不得夹杂中文理由，且应显式写出 P(B \\ A) ≥ 0 (by Nonnegativity)", ok: true, why: "太细心了！补齐不等式 $P(B \\setminus A) \\ge 0$ 并标注英文 <code>by Nonnegativity</code>，完整拿满分。" }
                ],
                fix: "Thus $P(B) = P(A) + P(B \\setminus A)$ by Additivity. Since $P(B \\setminus A) \\ge 0$ by Nonnegativity, we conclude $P(A) \\le P(B)$. Q.E.D.",
                note: "高频英文得分短语：<code>since disjoint</code> / <code>by Additivity</code> / <code>by Nonnegativity</code> / <code>by Normalization</code>。"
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
        }
      }
    ]
  }
];
