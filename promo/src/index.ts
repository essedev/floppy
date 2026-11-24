/** Entry of the Motio bundle: the shared tokens, the teaser's styles, then the compositions. */
import { registerRoot } from "@motiojs/motio";
import "../../design/tokens.css";
import "./ui/ui.css";
import { Root } from "./Root";

// The teaser is drawn in the light theme whatever the rendering machine prefers.
document.documentElement.dataset.theme = "light";

registerRoot(Root);
