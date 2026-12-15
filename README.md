# HemAgain · 双面绣续针

**Keep the longest possible prefix of a running stitch.** Record the holes you actually used. Get a minimum tail to unpick, every viable next hole and a printable route back to the start.

[下载离线 HTML](https://github.com/wangjiajie265-svg/HemAgain/releases/download/v0.1.0/HemAgain.html) · [手机界面](docs/mobile.png) · [计算核心](web/core.js) · [独立穷举检查](tools/oracle.js)

![A butterfly on the reversible stitch workbench](docs/preview.png)

## 为什么有时需要退好几针

图样中的每段线都要正反面各走一次。即使一针没有重复走线，也可能封住某个还没绣完的分支。继续往下绣，等发现问题时，往往记不清该拆到哪一针。

燕尾蝶练习图的第 271 针从 I3 回到 I4，把触角的两段线留在了无法到达的一边。之后又走了 5 针。可以保留前 270 针，从第 276 针按倒序拆回 6 针，在 I3 孔重新走向 H2。

1. 下载并打开 HTML。三个练习图都包含一次故意留下的错误。点「拆针顺序」查看退回路线。点击主按钮，从可保留的最后一个孔继续。
2. 在「自绘图样」中修改现有设计，或清空草图。依次点击相邻孔，重复画一段可擦除，点当前孔可结束这一笔。选择起针孔后应用。
3. 按真实顺序点选落针孔。允许录入走出图样或同面重复的针迹。绿色孔位给出所有仍能完成的下一针，程序会推荐其中一个。
4. 正面与镜像背面使用同一套正面坐标。默认固定视角，勾选「自动翻面」后，录入下一针时会自动切换到下一次行针所在面。
5. 可以打印完整针谱或只打印待绣部分。两种均包含必要的倒序拆针清单。保存 JSON 后可继续工作，页面不联网也不自动上传或保存记录。

## Model

A pattern is a connected graph of adjacent holes on a 21 × 17 grid. Horizontal, vertical and diagonal stitches are all permitted. Crossing diagonals only meet if they share an endpoint. One continuous thread starts on the front, alternates faces, uses each undirected segment once on each face and finishes at the original hole. A segment may go in the same direction on both faces. This last choice matters for odd cycles.

A repair can remove only a suffix of the recorded walk. Every preserved stitch must stay in its original position and on its original face. Thread length, anchoring, twist, tension and fabric damage are outside the model. The editor supports up to 320 distinct segments and a log of 1,000 strokes. The logic has been checked on graphs and in the browser. No physical fabric trials were performed.

## Why the repair is minimal

* Give each edge two copies, one per face. Consume the matching copy on each recorded move. Reject a non-pattern segment or a repeated same-face copy immediately.
* After a valid step, every unused edge must still be reachable from the needle in the undirected remainder. Without this property, completing the pattern while keeping the prefix is impossible.
* This connectivity test is also sufficient **for a prefix constructed as above**. Initially every vertex has equal front and back degree. An alternating walk consumes paired incidences at every internal visit. If the prefix is nonempty, replace it temporarily by a dummy edge with its two endpoint incidences colored like the first and last consumed incidences. A loop is allowed. This restores equality at all vertices, including coincident endpoints. When the remainder is nonempty, the start belongs to it by ordinary degree parity or coincides with the needle.
* Pair opposite-colored incidences at each vertex. The resulting circuits can be joined at any shared vertex by exchanging two pairs, preserving opposite colors. Connectivity merges them into a single circuit. Cutting out the dummy edge in the proper orientation gives the required continuation. With an empty prefix the same pairing argument directly gives a circuit. With no edges left the alternating walk has already closed.
* A prefix that cannot be extended cannot be rescued by appending further moves. The first rejected move therefore begins exactly the shortest removable suffix. The same test lists every viable next step. A straight-ahead preference breaks ties when generating one full completion.

## Reproduce

The project uses plain JavaScript and a Python standard-library bundler. Use Node 22+ and Python 3.10+.

```sh
node tools/oracle.js
node --test tests/core.test.js
python build.py
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

The independent oracle enumerates continuations with memoization, using no connectivity shortcut to assess a partial walk. On a four-hole square with both diagonals available, all 60 nonempty connected edge sets and every incident starting hole yield 8,192 distinct reachable states. Of these, 784 cannot be completed. The oracle and the solver agree on feasibility and 10,824 viable transitions. Tests also check all three larger designs, repeated strokes, crossings and malformed input. The offline browser suite covers five viewport widths, mirrored entry, editing, repair, JSON round-trip and print layout.

## Background

Joshua Holden's [The Graph Theory of Blackwork Embroidery](https://www.rose-hulman.edu/~holden/Preprints/blackwork.pdf) studies reversible routes, including a stronger opposite-direction condition. [Computational embroidery research](https://cccg.ca/proceedings/2008/paper33.pdf) also studies thread-length optimization. HemAgain addresses a different input to the graph problem. You have already stitched a specific ordered prefix and want to know how much work you can keep under the stated two-face rules.

All three geometric designs and the procedural fabric rendering are included in the source. No external images or runtime packages.

[MIT license](LICENSE)
