import { NodeTypes, createInterpolation, createSimpleExpression } from '@vue/compiler-dom';

const ARABIC = /[؀-ۿ]/;
const TRANSLATED_ATTRIBUTES = new Set(['placeholder', 'title', 'aria-label', 'description', 'label', 'detail', 'text', 'action']);

const translated = (text, loc) => createSimpleExpression(`$t(${JSON.stringify(text)})`, false, loc);

/**
 * Wraps static Arabic template text and attributes in $t() at compile time, so templates stay
 * readable Arabic and switch language reactively. Children are rewritten while their parent is
 * visited, before the compiler resolves expressions in them.
 */
export function translateStaticText(node) {
    if (node.type !== NodeTypes.ROOT && node.type !== NodeTypes.ELEMENT) return;

    node.children.forEach((child, index) => {
        if (child.type === NodeTypes.TEXT && ARABIC.test(child.content)) {
            node.children[index] = createInterpolation(translated(child.content, child.loc), child.loc);
        } else if (child.type === NodeTypes.ELEMENT) {
            child.props = child.props.map(prop => {
                if (prop.type !== NodeTypes.ATTRIBUTE || !prop.value || !TRANSLATED_ATTRIBUTES.has(prop.name) || !ARABIC.test(prop.value.content)) return prop;

                return { type: NodeTypes.DIRECTIVE, name: 'bind', rawName: `:${prop.name}`, arg: createSimpleExpression(prop.name, true, prop.nameLoc), exp: translated(prop.value.content, prop.value.loc), modifiers: [], loc: prop.loc };
            });
        }
    });
}
