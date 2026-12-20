/* ============================================================
   Learn · 阅读范式实验工坊数据（Reading Paradigm Lab Samples）
   严格遵守新写作规范：
     1. 一课只讲清一个核心概念（15–20 分钟可消化）
     2. 零 AI 教辅腔（禁用：锁死/铁律/秒杀/神技/核武器/毒瘤/封神/一表通杀）
     3. DKU 英文原词精准锚定 + 平实中文直觉 + 英文卷面标准写法
     4. 渐进分层：主线平顺易读，好奇处随手可点开「追根究底」与深层入口
   ============================================================ */

export const SAMPLES = [
  {
    id: "cs-main",
    course: "CS 201",
    badge: "专题 1 · 15 分钟 · 只讲 1 件事",
    title: "为什么 Java 打印一行字，要套五层外壳？",
    titleEn: "Anatomy of Your First Java Program: class & main(String[] args)",
    subtitle: "彻底拆清 public class Main 与 public static void main(String[] args) 里每一个词为什么存在，不再死背样板。",
    /* ── 范式 A：开放叙事 + 词级代码解剖 + 行内追根究底 ── */
    editorial: {
      lead: "在 Python 里，让电脑说出第一句话只要一行 <code>print(\"Hello\")</code>。但你刚打开 Java，老师就让你先敲 5 行陌生的英文，还告诉你「先照抄，以后就懂了」。如果你觉得不搞懂每个词为什么在这儿就根本背不下来——这种感觉非常正常。这 15 分钟，我们就只干一件事：把这 5 行代码里的每一个词都拆开，讲清它在干什么、为什么 Java 非要这么设计。",
      pyVsJava: {
        py: `# Python：直接从第 1 行开始跑
import sys

def main():
    print("Hello, DKU!")

if __name__ == "__main__":
    main()`,
        java: `// Java：所有代码都必须住在 class 里
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, DKU!");
    }
}`,
        bridge: "其实 Python 里也有一模一样的概念，只是平时帮你藏起来了：Java 的 <code>main(String[] args)</code>，对应的就是 Python 里写大项目时会看到的 <code>if __name__ == \"__main__\":</code>（程序入口）加上 <code>sys.argv</code>（命令行参数）。区别在于，Python 允许你把代码散写在文件顶层，而 Java 规定**一切代码必须放进一个类（class）里**。"
      },
      dissectHeading: "点击代码里的任意一个词，看它为什么存在",
      dissectHint: "先点你最看不懂的那个词（比如 static 或 String[] args）：",
      tokens: [
        {
          id: "t-pub1",
          code: "public",
          line: 1,
          role: "访问权限 · Access Modifier",
          short: "对外公开，谁都能访问这个类。",
          why: "运行程序的是外部的 Java 虚拟机（JVM），不是你这个文件自己。如果这个类不标 <code>public</code>，或者权限收得太紧，外面的启动器就不一定能顺利找到它。",
          python: "Python 默认所有模块顶层的东西都是公开的，没有强制的访问控制关键字。",
          depth: "第 2 周讲「封装（Encapsulation）」时，你会学到和 <code>public</code> 相对的 <code>private</code>（只允许类内部自己读写）。",
          deepLink: { label: "提前 30 秒看懂 public vs private", body: "把一个 <code>class</code> 想成一台自动售货机：投币口和出货口是 <code>public</code>（对外公开的操作按钮），里面的钱箱和电路板是 <code>private</code>（锁在机箱里，不让外部随便乱改）。入口类 <code>Main</code> 相当于大门，自然得是 <code>public</code>。" }
        },
        {
          id: "t-cls",
          code: "class Main",
          line: 1,
          role: "类容器 · Class Declaration",
          short: "定义一个名叫 Main 的「代码容器」，且文件名必须叫 Main.java。",
          why: "Java 是一门纯粹的面向对象语言（Object-Oriented Language）。在它的世界观里，代码不能像散沙一样飘在文件里，必须先放进一个叫 <code>class</code> 的蓝图盒子里。为了编译器能按名字瞬间定位文件，Java 规定：如果类是 <code>public class Main</code>，磁盘上的文件名必须一字不差地叫 <code>Main.java</code>（区分大小写）。",
          python: "Python 允许你直接在文件里写 <code>print()</code>，不强制包在 <code>class</code> 里；Java 把「装进 class」设成了硬性语法门槛。",
          depth: "第 1 周你只需要把 <code>class</code> 当成「装一组静态方法的文件夹」；到了第 2 周，它会正式变成「造对象的图纸」。",
          deepLink: { label: "如果把类名改成 Hello 但文件名还是 Main.java 会怎样？", body: "<code>javac</code> 编译器会在编译阶段直接报错：<code>class Hello is public, should be declared in a file named Hello.java</code>。连跑都跑不起来。" }
        },
        {
          id: "t-pub2",
          code: "public",
          line: 2,
          role: "方法可见性 · Public Entry",
          short: "允许类外部的 JVM 启动器调用这个 main 方法。",
          why: "就算外层 <code>class Main</code> 是公开的，里面的方法也可以各自设权限。如果 <code>main</code> 写成 <code>private</code>，JVM 站在类外面就敲不开这扇门，启动时会直接报错说找不到可执行的入口。",
          python: "Python 函数默认都是外部可调用的，不需要专门写 <code>public</code>。",
          depth: "和上面第 1 行的 <code>public</code> 属于同一套权限系统，第 2 周会完整对比 <code>public / protected / private</code>。"
        },
        {
          id: "t-static",
          code: "static",
          line: 2,
          role: "静态修饰 · Belongs to the Class",
          short: "不用先「造对象（new）」，直接就能喊它运行。",
          why: "这是初学者最容易卡住的词，但道理其实很直白：普通方法属于某一个具体对象（比如「某一只狗.叫()」，你得先 <code>new Dog()</code> 造出这只狗，才能让它叫）。但程序刚刚启动的那一微秒，<strong>内存里一个对象都还没来得及造出来</strong>！所以 JVM 需要一个直接挂在 <code>Main</code> 图纸本身上的方法，不用 <code>new Main()</code> 就能立刻执行——这个「挂在类本身上、不依赖具体对象」的标记，就叫 <code>static</code>。",
          python: "类似 Python 里的模块级函数，或者类里面的 <code>@staticmethod</code>。",
          depth: "第 1 周我们写的所有辅助函数（如 <code>add</code>、<code>isPrime</code>）都会加 <code>static</code>，这样在 <code>main</code> 里就能直接调用；第 2 周开始造真实对象后，实例方法就会去掉 <code>static</code>。",
          deepLink: { label: "提前透视：如果我删掉 static，JVM 为什么会拒绝启动？", body: "你把 <code>static</code> 删掉，<code>javac</code> 甚至能编译通过（因为语法上它只是一个普通的实例方法）；但你一运行 <code>java Main</code>，JVM 会立刻报错：<code>Error: Main method is not static in class Main</code>——JVM 不知道该用什么参数帮你 <code>new Main()</code>。" }
        },
        {
          id: "t-void",
          code: "void",
          line: 2,
          role: "返回类型 · Return Type",
          short: "声明这个方法跑完后「不往外返回任何数值」。",
          why: "Java 是静态类型语言（Static Typing）：每个方法在名字前面，必须提前向编译器交代「我干完活会交回什么类型的值」。比如做加法的 <code>add</code> 会交回一个整数，所以写 <code>int add(...)</code>；而 <code>main</code> 只是程序的总入口，跑完直接退出，不向调用者返回计算结果，所以用专门的单词 <code>void</code>（空的、无返回值）占位。",
          python: "Python 函数不写 <code>return</code> 时默认悄悄返回 <code>None</code>，不用在函数头声明。",
          depth: "你在 §1.2 学习自定义方法时，会频繁在 <code>void</code>（只做事、比如打印）和具体返回类型（<code>int / double / boolean</code>，算完把结果交出去）之间做选择。"
        },
        {
          id: "t-main",
          code: "main",
          line: 2,
          role: "约定入口名 · Entry Point Name",
          short: "不是 Java 语言的关键字，而是 JVM 写死认准的「起点暗号」。",
          why: "一个大项目里可能有几百个类、几千个方法，JVM 点开程序时从哪一行开始跑？它和全世界的 Java 程序员做了一个固定约定：启动时专门去找名字叫 <code>main</code>、且签名完全匹配的方法。",
          python: "Python 是从脚本第 1 行一路往下读；Java 不看行号顺序，哪怕把 <code>main</code> 写在文件最底端，JVM 依然从它开始跑。"
        },
        {
          id: "t-args",
          code: "String[] args",
          line: 2,
          role: "命令行参数 · Command-Line Arguments",
          short: "一个装字符串的数组，用来接住你在终端启动程序时顺手传进来的文字。",
          why: "当你平时在终端里敲 <code>java Main alice 2026</code> 启动程序时，JVM 会把后面的 <code>\"alice\"</code> 和 <code>\"2026\"</code> 打包成一个字符串数组 <code>String[]</code>，塞进变量 <code>args</code> 里交给你（<code>args[0]</code> 就是 <code>\"alice\"</code>）。哪怕你这次什么都不传，<code>args</code> 也只是个长度为 0 的空数组——但括号里必须留着这个接口位，JVM 才能认出这是标准入口。",
          python: "完全对应 Python 里的 <code>sys.argv[1:]</code>。顺便一提，<code>args</code> 只是个约定俗成的变量名（arguments 的缩写），你改成 <code>String[] input</code> 也能正常跑，但全行业都习惯写 <code>args</code>。",
          depth: "数组 <code>[]</code> 的完整语法会在第 1 周后半（数组专题）详细展开。"
        },
        {
          id: "t-print",
          code: "System.out.println(...)",
          line: 3,
          role: "标准输出 · Standard Output",
          short: "调用「系统 → 标准输出流 → 打印并换行」。",
          why: "拆成三段就不再像咒语了：<code>System</code> 是 Java 内置的系统工具类；<code>out</code> 是它里面指向屏幕控制台的输出通道；<code>println</code>（print line）是让通道打印文字并在末尾换行的动作（如果不想换行，就用 <code>System.out.print</code>）。",
          python: "对应 Python 的 <code>print(...)</code>。Python 把换行做成默认参数 <code>end=\"\\n\"</code>，Java 则分成了 <code>println</code> 和 <code>print</code> 两个方法。"
        }
      ],
      curiosities: [
        {
          q: "追根究底：那我为什么不能像 Python 那样，直接把 print 写在文件第一行？",
          a: "这不是 Java 故意为难新手，而是它在 1995 年设计时服务于大型工程团队的取舍：当代码量涨到几十万行、几十个人协作时，把所有变量和函数都归属到明确的 <code>class</code> 边界里，能防止命名撞车，也让编译器在运行前就能核查完所有依赖关系。代价就是「写 1 行 Hello World 时显得太重」——顺便一提，最新的 Java 21+ 甚至专门为教学引入了简化写法，但 DKU CS 201 的作业、考试和工业界主流代码都要求写标准完整的 <code>public class</code> 与 <code>public static void main(String[] args)</code>。"
        },
        {
          q: "追根究底：我现在第 1 周，到底哪些必须彻底懂，哪些可以放心先放一放？",
          a: "给你划一条很轻松的界线：<br><strong>现在就该懂的：</strong><code>class</code> 是代码容器、类名与文件名一致；<code>void</code> 是不返回值；<code>System.out.println</code> 打印换行；每句结尾要写分号 <code>;</code>。<br><strong>知道大概意思、第 2 周自然会彻底贯通的：</strong><code>public</code>（权限控制）和 <code>static</code>（类 vs 对象）的底层内存差别——你现在已经知道「启动时还没对象所以加 <code>static</code>」，就已经超过 90% 死背样板的同学了。"
        }
      ],
      check: {
        prompt: "合上上面的解释，拿 10 秒检验自己是真的懂了，不是背的：",
        q: "如果一个同学把入口写成 <code>public void main(String[] args)</code>（漏掉了 <code>static</code>），点击编译和运行时会发生什么？为什么？",
        opts: [
          { text: "编译就报错，因为 Java 语法不允许出现叫 main 的普通方法", ok: false, why: "其实语法完全允许！一个类里可以有叫 <code>main</code> 的普通实例方法，<code>javac</code> 不会拦它。" },
          { text: "编译能过，但运行时 JVM 报错拒绝启动，因为还没造出对象没法调用非 static 方法", ok: true, why: "完全准确！程序刚启动时内存里还没有 <code>Main</code> 的实例对象，JVM 只能调用挂在类本身上的 <code>static</code> 入口。" },
          { text: "能正常运行，只是不能接收命令行参数 args", ok: false, why: "控制命令行参数的是 <code>String[] args</code>，不是 <code>static</code>。" }
        ]
      }
    },
    /* ── 范式 B：苏格拉底连环追问（把你会问 AI 的 4 步编成互动主线） ── */
    socratic: [
      {
        step: "第 1 问 · 先动手破坏它",
        prompt: "下面是最短的 Java 程序。不要背它——试着**点击删掉其中任意一个词**，看看编译器（javac）或虚拟机（JVM）会怎么反应：",
        kind: "breaker",
        pieces: [
          { id: "b-pub", code: "public", stage: "运行期报错（JVM）", err: "Error: Main method not found in class Main", explain: "如果把入口方法的 <code>public</code> 改成 <code>private</code>，外部的 JVM 站在类外面看不到这个方法，启动时会直接拒之门外。" },
          { id: "b-static", code: "static", stage: "运行期报错（JVM）", err: "Error: Main method is not static in class Main", explain: "语法本身合法所以能过编译，但程序启动那一刻还没有任何对象实例，JVM 没法直接调用一个非静态方法。" },
          { id: "b-void", code: "void", stage: "编译期报错（javac）", err: "error: invalid method declaration; return type required", explain: "Java 强要求每个方法必须声明返回类型。哪怕不返回任何值，也必须明明白白写上 <code>void</code>。" },
          { id: "b-args", code: "String[] args", stage: "运行期找不到入口（JVM）", err: "Error: Main method not found, please define as: public static void main(String[] args)", explain: "<code>main()</code> 没有参数列表时，JVM 不认为这是标准启动入口——它只认带 <code>String[]</code> 参数的完整签名，用来承接终端传进来的命令行参数（类似 Python 的 <code>sys.argv</code>）。" }
        ],
        followups: [
          { q: "那外层的 class 名字可以随便起吗？", a: "可以，但只要前面带了 <code>public</code>，文件名必须和它一字不差（大小写敏感）。比如 <code>public class Lab01</code> 必须保存在 <code>Lab01.java</code> 里。" },
          { q: "括号里的 args 可以改名叫其他词吗？", a: "可以！<code>args</code> 只是参数变量名（arguments 的缩写），改成 <code>String[] params</code> 完全能跑；但 <code>String[]</code> 这个类型不能改。" }
        ]
      },
      {
        step: "第 2 问 · 那为什么 Python 不需要这些？",
        prompt: "学过 Python 的你肯定会问：同样打印一句 Hello，为什么 Python 1 行搞定，Java 要写 5 行？先选出你认为最核心的原因：",
        kind: "predict",
        opts: [
          { text: "Java 只是年代更老，语法写得比较长而已", ok: false, why: "Python（1991 年）其实比 Java（1995 年）还要早诞生 4 年！真正的原因不是年代，而是两门语言的设计目标不同。" },
          { text: "Java 把「一切装进类 + 运行前静态查类型」设成强制规则，牺牲短脚本的轻便，换取大项目的安全与性能", ok: true, why: "说到点子上了！Python 追求脚本随写随跑（动态解释）；Java 为大型工程设计，要求运行前用 <code>javac</code> 做全盘体检，因此把类边界、权限、返回类型全部显式写在代码里。" }
        ],
        followups: [
          { q: "那编译期（javac）和运行期（JVM）到底各管什么？", a: "<code>javac</code> 只「看代码字面」：少分号、拼错类名、漏写 <code>void</code>、把文字塞进 <code>int</code> 变量，都会在编译期拦死。而像 <code>10 / 0</code> 这种要真正跑起来才知道的错误，才会留到运行期由 JVM 抛出异常。" }
        ]
      },
      {
        step: "第 3 问 · 现在你自己能默写出来了吗？",
        prompt: "把刚刚拆清的 4 个理由串成一句话，试试不用死背、靠意思把入口签名还原出来：",
        kind: "reveal",
        clue: "「对外公开」 + 「不用造对象直接跑」 + 「不返回值」 + 「入口暗号（命令行字符串数组）」",
        answer: "<code>public static void main(String[] args)</code> —— 以后每写一个词，你脑子里对应的都是它的具体职责，而不是一串无意义的英文字母。"
      }
    ]
  },
  {
    id: "cs-types",
    course: "CS 201",
    badge: "专题 2 · 15 分钟 · 只讲 1 件事",
    title: "Java 的数值类型、整数除法与「倒水式」类型转换",
    titleEn: "Primitive Numeric Types, Widening Conversion & Explicit Casting",
    subtitle: "用「不同大小的水杯」讲透为什么 7 / 2 得 3、什么是自动宽化转换（Widening Conversion），以及何时必须显式强转（Explicit Casting）。",
    editorial: {
      lead: "在 Python 里，数字几乎不用操心类型：<code>7 / 2</code> 自动给你 <code>3.5</code>，大整数可以无限长。但 Java 在声明变量的那一刻，就要求你为它挑好一个固定容量的「内存盒子」（叫做基本类型，<strong>Primitive Type</strong>）。如果你只背「char/int → long → double 宽化自动」，当然云里雾里；换个画面——把不同类型想象成<strong>不同容量的水杯</strong>，整套规则 3 分钟就能彻底通透。",
      cupsLab: true,
      curiosities: [
        {
          q: "追根究底：为什么 Java 里 char（字符）也能倒进 int 水杯里做加减法？",
          a: "电脑内存里其实根本没有「字母 A」这种东西，所有字符底层存的都是一个编号（Unicode / ASCII 码）：比如 <code>'A'</code> 存的是数字 <code>65</code>，<code>'a'</code> 存的是 <code>97</code>，<code>'0'</code> 存的是 <code>48</code>。因为 <code>char</code> 占 2 字节（非负整数 0 到 65535），而 <code>int</code> 占 4 字节（能装到 21 亿），把 <code>char</code> 倒进 <code>int</code> 水杯完全装得下，所以 Java 允许自动宽化（<strong>Widening Conversion</strong>）！这就解释了为什么 <code>'a' + 1</code> 算出来是整数 <code>98</code>；如果你想把 <code>98</code> 再变回字符 <code>'b'</code>，就得大杯倒小杯，写显式强转 <code>(char)('a' + 1)</code>。"
        },
        {
          q: "追根究底：为什么 double ratio = 7 / 2; 最终得到的是 3.0，而不是 3.5？",
          a: "因为 Java 算赋值语句时，<strong>先算等号右边，再往左边水杯里倒</strong>。等号右边是 <code>7 / 2</code>：<code>7</code> 和 <code>2</code> 都是 <code>int</code>，两个整数相除时，Java 会直接砍掉小数部分（向零截断，<strong>Truncation toward zero</strong>），算出一个 <code>int</code> 结果 <code>3</code>。等算完了，才把 <code>3</code> 倒进左边的 <code>double</code> 水杯里，变成 <code>3.0</code>——小数点后的 <code>0.5</code> 早就丢了！想保住小数，必须在做除法之前就把至少一边变成 <code>double</code>，比如 <code>7 / 2.0</code> 或 <code>(double) 7 / 2</code>。"
        },
        {
          q: "中英术语精准对照：千万别把「自动提升」和「强转」全叫成 Casting",
          a: "英文教材里这两件事有明确区分：<br>1. <strong>Widening Conversion（宽化转换 / 自动提升）</strong>：小杯倒大杯（如 <code>int → double</code>），不会丢范围，Java <strong>自动完成</strong>，不需要写括号。<br>2. <strong>Narrowing Conversion（窄化转换）</strong>：大杯倒小杯（如 <code>double → int</code>），可能丢掉小数或溢出，编译器默认拦截；你必须亲手写上 <strong>Explicit Casting（显式强制类型转换）</strong>，例如 <code>(int) 3.9</code>，相当于向编译器签字确认：「我知道小数会被砍掉变成 <code>3</code>，后果我自负」。"
        }
      ],
      check: {
        prompt: "用刚建立的「水杯 + 运算顺序」画面心算这一题：",
        q: "执行 <code>int k = (int) 3.9 + 2.8;</code> 能通过编译吗？如果不改括号，<code>(int) 3.9</code> 到底作用在谁身上？",
        opts: [
          { text: "能通过编译，结果是 6（先把 3.9 + 2.8 算成 6.7 再砍小数）", ok: false, why: "注意优先级：<code>(int)</code> 只紧紧贴着它右边的 <code>3.9</code>，并不是套住整个加法！" },
          { text: "编译报错！因为 (int) 只把 3.9 变成了 3，接着 3 + 2.8 又变成了 double 5.8，无法自动塞进 int k", ok: true, why: "太精准了！<code>(int)</code> 的优先级高于 <code>+</code>：先算 <code>(int) 3.9 → 3</code>，再算 <code>3 + 2.8 → 5.8</code>（double），大杯没法自动倒进 <code>int k</code>，编译器直接报错！想合起来截断必须加括号：<code>(int)(3.9 + 2.8)</code>。" },
          { text: "能通过编译，结果是 5（分别把 3.9 和 2.8 截断成 3 和 2）", ok: false, why: "<code>(int)</code> 不会自动传染给后面的 <code>2.8</code>，想分别截断得写 <code>(int) 3.9 + (int) 2.8</code>。" }
        ]
      }
    },
    socratic: [
      {
        step: "第 1 问 · 为什么 7 / 2 在 Java 里不是 3.5？",
        prompt: "在 Python 里，<code>7 / 2</code> 是 <code>3.5</code>，要整除得专门写 <code>7 // 2</code>。但在 Java 里，你写下 <code>double ratio = 7 / 2;</code> 后，<code>ratio</code> 的值会是多少？先猜一下：",
        kind: "predict",
        opts: [
          { text: "3.5 —— 因为左边已经声明成 double 了", ok: false, why: "这是 Python 转 Java 最常踩的错觉！Java 算表达式时，等号右边根本「看不见」左边是什么类型。<code>7 / 2</code> 两边都是 <code>int</code>，先算出整数 <code>3</code>，然后才把 <code>3</code> 转成 <code>3.0</code> 放进 <code>ratio</code>。" },
          { text: "3.0 —— 右边两个 int 先做整数除法得到 3，再放进 double 变成 3.0", ok: true, why: "完全正确！想得到 <code>3.5</code>，必须让除法发生时至少有一边是 <code>double</code>：写 <code>7 / 2.0</code> 或者 <code>(double) 7 / 2</code>。" }
        ],
        followups: [
          { q: "那负数 -7 / 2 在 Java 和 Python 里一样吗？", a: "不一样！Python 的 <code>-7 // 2</code> 向负无穷取整得到 <code>-4</code>；Java 的 <code>-7 / 2</code> 是<strong>向零截断（Truncation toward zero）</strong>，直接把 <code>-3.5</code> 的小数砍掉，得到 <code>-3</code>。" }
        ]
      },
      {
        step: "第 2 问 · 小杯倒大杯 vs 大杯倒小杯",
        prompt: "Java 有 4 种常见数值水杯：<code>int</code>（4 字节整数）→ <code>long</code>（8 字节大整数）→ <code>double</code>（8 字节小数）。如果你把一个 <code>double</code>（3.9）直接写 <code>int x = 3.9;</code>，编译器会怎么做？",
        kind: "predict",
        opts: [
          { text: "自动四舍五入成 4 存进去", ok: false, why: "Java 绝不会悄悄帮你四舍五入！任何可能丢失信息的大杯倒小杯（Narrowing Conversion），编译器都会直接报错拦下来。" },
          { text: "直接编译报错（possible lossy conversion），除非你用 (int) 显式强转签字确认", ok: true, why: "没错！编译器要求你写 <code>int x = (int) 3.9;</code>（<strong>Explicit Casting</strong>），并且结果是直接砍掉小数得 <code>3</code>（不四舍五入）。如果想四舍五入，应该用 <code>Math.round(3.9)</code>。" }
        ],
        followups: [
          { q: "那 char 为什么也能自动倒进 int 里？", a: "因为 <code>char</code> 在底层就是 0 到 65535 的整数编码（Unicode/ASCII），2 字节小杯倒进 4 字节 <code>int</code> 大杯完全安全，所以属于 <strong>Widening Conversion</strong>。" }
        ]
      },
      {
        step: "第 3 问 · 一句话带走这节课",
        prompt: "点击核对本节唯一需要记住的底层逻辑：",
        kind: "reveal",
        clue: "小杯倒大杯（Widening）自动过；大杯倒小杯（Narrowing）必签字（Explicit Casting），而且直接砍小数、不四舍五入。",
        answer: "<strong>记住两条即可：</strong>① <code>int / int</code> 先按整数向零截断，想留小数先把一边变 <code>double</code>；② <code>(int)</code> 优先级高于 <code>+ - * /</code>，需要强转整个表达式时别忘加括号 <code>(int)(...)</code>。"
      }
    ]
  },
  {
    id: "m206-axioms",
    course: "MATH 206",
    badge: "专题 3 · 20 分钟 · 只讲 1 件事",
    title: "概率到底是怎么定义的？样本空间与三条公理",
    titleEn: "Sample Space & Kolmogorov's Three Axioms of Probability",
    subtitle: "不把四种模型硬塞在一起：这一节只把「样本空间、事件、三条公理」讲通，并让你能用规范的 DKU 英文写完第一道公理证明题。",
    editorial: {
      lead: "中学算概率，我们总觉得它很直观——「想要的个数除以总个数」。但如果硬币不均匀，或者飞镖落进一个连续正方形里（点数无穷多，没法数个数），这套土办法就失效了。1933 年，数学家 Kolmogorov 用极简的方式重新搭起了概率论的地基：他不管你是在掷骰子还是投飞镖，只规定<strong>任何合法的概率规则，必须同时守住三条底线</strong>。这 20 分钟，我们把样本空间、这三条公理，以及它们在 DKU 英文考卷里的标准证明写法一次理顺。",
      axiomsBlock: true,
      proofLab: true,
      curiosities: [
        {
          q: "追根究底：为什么第 3 条公理要强调「Countable Additivity（可数可加）」，而不是只说两个事件相加？",
          a: "如果你只研究掷一次骰子（最多 6 种结果），有限个互斥事件相加就够用了。但很快你就会遇到<strong>无穷多次试验</strong>，比如「一直抛硬币直到第一次出现正面」——可能第 1 次停、第 2 次停、第 3 次停……一直到无穷大（可数无穷个结果 $\\{1, 2, 3, \\dots\\}$）。只有把第 3 条公理写成可数无穷和 $P(\\bigcup_{i=1}^{\\infty} A_i) = \\sum_{i=1}^{\\infty} P(A_i)$，我们才能合法地用无穷级数去算「偶数次才停下的概率」。"
        },
        {
          q: "追根究底：那 P(∅) = 0 为什么没有被单独列成第 4 条公理？",
          a: "因为公理越少越美——能从前三条推出来的，就不必当成公理！证明只要两行英文：<br>Since $S = S \\cup \\emptyset$ and $S \\cap \\emptyset = \\emptyset$ (disjoint), <strong>by Additivity</strong>, $P(S) = P(S) + P(\\emptyset)$. Subtracting $P(S)$ from both sides yields $P(\\emptyset) = 0$."
        },
        {
          q: "DKU 英文考卷提醒：证明题必须用英文写明依据，不要只甩等号",
          a: "在 DKU 的 MATH 206 试卷中，公理证明题（例如证明单调性 $A \\subseteq B \\Rightarrow P(A) \\le P(B)$ 或容斥公式）全程以<strong>英文</strong>评分。批改老师重点看两点：① 你是否把集合明确拆成了<strong>互不相交（disjoint）</strong>的并集；② 每一步变形旁是否标注了英文依据，例如 <code>by Nonnegativity</code>、<code>by Normalization</code>、<code>by Additivity (since disjoint)</code>。"
        }
      ],
      check: {
        prompt: "检查一下你对三条公理和「互斥（Disjoint）」前提的敏感度：",
        q: "一位同学在证明 $P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$ 时，第一步直接写 <code>P(A ∪ B) = P(A) + P(B) by Additivity</code>。老师为什么当场扣光了分？",
        opts: [
          { text: "因为 Additivity 只适用于无穷多个事件，不能用于两个事件", ok: false, why: "有限个互斥事件是可数可加的特例（把后面的 $A_3, A_4, \\dots$ 全取成 $\\emptyset$ 即可），两个互斥事件完全可以用 Additivity。" },
          { text: "因为题目没说 A 和 B 互斥（disjoint），它们可能有交集 A ∩ B，不能直接套用 Additivity", ok: true, why: "正中要害！使用 Additivity 之前，必须先检查或构造出 <strong>disjoint</strong>（互不相交）的集合拆分，例如把 $A \\cup B$ 拆成 $B$ 和 $A \\setminus (A \\cap B)$。" },
          { text: "因为应该写 by Normalization 而不是 by Additivity", ok: false, why: "Normalization 只管整张样本空间 $P(S) = 1$，不管两个事件的并集。" }
        ]
      }
    },
    socratic: [
      {
        step: "第 1 问 · 先分清两个最容易混的名词",
        prompt: "假设你掷一颗 6 面骰子。我们把所有可能结果装进集合 $S = \\{1, 2, 3, 4, 5, 6\\}$，这叫 <strong>Sample Space（样本空间）</strong>。那么下面哪个写法才是一个合法的 <strong>Event（事件）</strong>？",
        kind: "predict",
        opts: [
          { text: "2 —— 单个数字本身就是一个事件", ok: false, why: "细节就在这儿！数字 <code>2</code> 是一个 <strong>Outcome（基本结果，写为 $2 \\in S$）</strong>；而事件必须是一个<strong>子集（Subset）</strong>，就算只包含点数 2，也要打上花括号写成 $\\{2\\} \\subseteq S$。" },
          { text: "{2, 4, 6} 或 {2} —— 事件必须是样本空间 S 的子集（Subset）", ok: true, why: "非常清晰！基本结果是点（$s \\in S$），事件是圈起来的集合（$A \\subseteq S$）。概率函数 $P$ 吃进去的永远是「事件（子集）」，吐出来一个 0 到 1 之间的数。" }
        ],
        followups: [
          { q: "为什么要这么较真地区分 2 和 {2}？", a: "因为后面你要对事件做并集（$\\cup$）、交集（$\\cap$）和补集（$A^c$）运算——集合运算只能作用在集合上，不能对两个光秃秃的数字做并集。" }
        ]
      },
      {
        step: "第 2 问 · 如果让你给「概率」定最底线的 3 条规矩",
        prompt: "把样本空间 $S$ 想象成一块总重量恰好 1 kg 的粘土，给每个事件 $A \\subseteq S$ 称重记作 $P(A)$。你认为哪三条规矩缺一不可？",
        kind: "reveal",
        clue: "① 每块粘土不能是负重量；② 整块粘土总重是多少？③ 把互不重叠的碎块拼在一起，总重量怎么算？",
        answer: "这正是 <strong>Kolmogorov's Three Axioms</strong>：<br>1. <strong>Nonnegativity（非负性）</strong>：$P(A) \\ge 0$；<br>2. <strong>Normalization（归一化）</strong>：$P(S) = 1$；<br>3. <strong>Countable Additivity（可数可加性）</strong>：若 $A_1, A_2, \\dots$ 两两互斥（pairwise disjoint, $A_i \\cap A_j = \\emptyset$），则 $P(\\bigcup_{i=1}^{\\infty} A_i) = \\sum_{i=1}^{\\infty} P(A_i)$。"
      },
      {
        step: "第 3 问 · 实战：怎么只靠三条公理证明「大集合概率更大」？",
        prompt: "DKU 考题：<em>Prove that if $A \\subseteq B$, then $P(A) \\le P(B)$.</em> 你手里只有三条公理，第一步该怎么把 $B$ 拆开？",
        kind: "predict",
        opts: [
          { text: "把 B 拆成两块互不重叠的部分：B = A ∪ (B \\ A)，其中 A ∩ (B \\ A) = ∅", ok: true, why: "漂亮！拆成 disjoint 两块后，直接套 <strong>by Additivity</strong> 得 $P(B) = P(A) + P(B \\setminus A)$；再套 <strong>by Nonnegativity</strong> 知 $P(B \\setminus A) \\ge 0$，立即推出 $P(A) \\le P(B)$！" },
          { text: "直接说「因为 B 包含 A，所以 B 的元素比 A 多，故 P(B) ≥ P(A)」", ok: false, why: "如果 $S$ 是连续区间 $[0, 1]$，点没法「数个数」，且考试要求只用公理推导，不能只靠口头直觉。" }
        ],
        followups: [
          { q: "B \\ A 这个反斜杠符号是什么意思？", a: "$B \\setminus A$ 读作「$B$ minus $A$」（集合差，Set Difference），意思是在 $B$ 里面、但不在 $A$ 里面的那一块（等价于 $B \\cap A^c$）。" }
        ]
      }
    ]
  }
];
