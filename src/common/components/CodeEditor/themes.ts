import { EditorView } from "@codemirror/view"
import { color, oneDark } from "@codemirror/theme-one-dark"

export { oneDark } from "@codemirror/theme-one-dark"
export { materialDark } from "cm6-theme-material-dark"
export { nord } from "cm6-theme-nord"
export {
  amy,
  ayuLight,
  barf,
  bespin,
  birdsOfParadise,
  boysAndGirls,
  clouds,
  cobalt,
  coolGlow,
  dracula,
  espresso,
  noctisLilac,
  rosePineDawn,
  smoothy,
  solarizedLight,
  tomorrow
} from "thememirror"

// 控制台面板自带深色底，编辑器必须整体透明，否则 oneDark 的 #282c34 会盖住面板底色。
// 主题类与 .cm-editor 落在同一个根元素上，后代选择器必须用 & 锚定根节点，并借此提高特异度。
export const consoleDark = [
  oneDark,
  EditorView.theme(
    {
      "&.cm-editor": {
        backgroundColor: "transparent",
        color: color.ivory,
        fontSize: "13px"
      },
      "&.cm-editor .cm-scroller": { fontFamily: '"Fira Code", ui-monospace, monospace' },
      "&.cm-editor .cm-gutters": { backgroundColor: "transparent" },
      "&.cm-editor .cm-panels": { backgroundColor: "transparent" },
      "&.cm-editor .cm-activeLine": { backgroundColor: "transparent" },
      "&.cm-editor .cm-activeLineGutter": { backgroundColor: "transparent" }
    },
    { dark: true }
  )
]
