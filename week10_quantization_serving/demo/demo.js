/*! @huggingface/jinja 0.5.10
MIT License

Copyright (c) 2023 Hugging Face

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const JinjaTemplate = (() => {
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => {
  __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
  return value;
};

// src/lexer.ts
var TOKEN_TYPES = Object.freeze({
  Text: "Text",
  // The text between Jinja statements or expressions
  NumericLiteral: "NumericLiteral",
  // e.g., 123, 1.0
  StringLiteral: "StringLiteral",
  // 'string'
  Identifier: "Identifier",
  // Variables, functions, statements, booleans, etc.
  Equals: "Equals",
  // =
  OpenParen: "OpenParen",
  // (
  CloseParen: "CloseParen",
  // )
  OpenStatement: "OpenStatement",
  // {%
  CloseStatement: "CloseStatement",
  // %}
  OpenExpression: "OpenExpression",
  // {{
  CloseExpression: "CloseExpression",
  // }}
  OpenSquareBracket: "OpenSquareBracket",
  // [
  CloseSquareBracket: "CloseSquareBracket",
  // ]
  OpenCurlyBracket: "OpenCurlyBracket",
  // {
  CloseCurlyBracket: "CloseCurlyBracket",
  // }
  Comma: "Comma",
  // ,
  Dot: "Dot",
  // .
  Colon: "Colon",
  // :
  Pipe: "Pipe",
  // |
  CallOperator: "CallOperator",
  // ()
  AdditiveBinaryOperator: "AdditiveBinaryOperator",
  // + - ~
  MultiplicativeBinaryOperator: "MultiplicativeBinaryOperator",
  // * / // %
  ExponentiationBinaryOperator: "ExponentiationBinaryOperator",
  // **
  ComparisonBinaryOperator: "ComparisonBinaryOperator",
  // < > <= >= == !=
  UnaryOperator: "UnaryOperator",
  // ! - +
  Comment: "Comment"
  // {# ... #}
});
var Token = class {
  /**
   * Constructs a new Token.
   * @param {string} value The raw value as seen inside the source code.
   * @param {TokenType} type The type of token.
   */
  constructor(value, type) {
    this.value = value;
    this.type = type;
  }
};
function isWord(char) {
  return /\w/.test(char);
}
function isInteger(char) {
  return /[0-9]/.test(char);
}
function isWhitespace(char) {
  return /\s/.test(char);
}
var ORDERED_MAPPING_TABLE = [
  // Control sequences
  ["{%", TOKEN_TYPES.OpenStatement],
  ["%}", TOKEN_TYPES.CloseStatement],
  ["{{", TOKEN_TYPES.OpenExpression],
  ["}}", TOKEN_TYPES.CloseExpression],
  // Single character tokens
  ["(", TOKEN_TYPES.OpenParen],
  [")", TOKEN_TYPES.CloseParen],
  ["{", TOKEN_TYPES.OpenCurlyBracket],
  ["}", TOKEN_TYPES.CloseCurlyBracket],
  ["[", TOKEN_TYPES.OpenSquareBracket],
  ["]", TOKEN_TYPES.CloseSquareBracket],
  [",", TOKEN_TYPES.Comma],
  [".", TOKEN_TYPES.Dot],
  [":", TOKEN_TYPES.Colon],
  ["|", TOKEN_TYPES.Pipe],
  // Comparison operators
  ["<=", TOKEN_TYPES.ComparisonBinaryOperator],
  [">=", TOKEN_TYPES.ComparisonBinaryOperator],
  ["==", TOKEN_TYPES.ComparisonBinaryOperator],
  ["!=", TOKEN_TYPES.ComparisonBinaryOperator],
  ["<", TOKEN_TYPES.ComparisonBinaryOperator],
  [">", TOKEN_TYPES.ComparisonBinaryOperator],
  // Arithmetic operators
  ["+", TOKEN_TYPES.AdditiveBinaryOperator],
  ["-", TOKEN_TYPES.AdditiveBinaryOperator],
  ["~", TOKEN_TYPES.AdditiveBinaryOperator],
  ["**", TOKEN_TYPES.ExponentiationBinaryOperator],
  // NOTE: must come before "*" so that "**" is matched first
  ["*", TOKEN_TYPES.MultiplicativeBinaryOperator],
  ["//", TOKEN_TYPES.MultiplicativeBinaryOperator],
  // NOTE: must come before "/" so that "//" is matched first
  ["/", TOKEN_TYPES.MultiplicativeBinaryOperator],
  ["%", TOKEN_TYPES.MultiplicativeBinaryOperator],
  // Assignment operator
  ["=", TOKEN_TYPES.Equals]
];
var ESCAPE_CHARACTERS = /* @__PURE__ */ new Map([
  ["n", "\n"],
  // New line
  ["t", "	"],
  // Horizontal tab
  ["r", "\r"],
  // Carriage return
  ["b", "\b"],
  // Backspace
  ["f", "\f"],
  // Form feed
  ["v", "\v"],
  // Vertical tab
  ["'", "'"],
  // Single quote
  ['"', '"'],
  // Double quote
  ["\\", "\\"]
  // Backslash
]);
function preprocess(template, options = {}) {
  if (template.endsWith("\n")) {
    template = template.slice(0, -1);
  }
  if (options.lstrip_blocks) {
    template = template.replace(/^[ \t]*({[#%-])/gm, "$1");
  }
  if (options.trim_blocks) {
    template = template.replace(/([#%-]})\n/g, "$1");
  }
  return template.replace(
    /(\s*){%(-?)\s*(?:end)?generation\s*(-?)%}(\s*)/gs,
    (_, before, lstrip, rstrip, after) => (lstrip ? "" : before) + (rstrip ? "" : after)
  );
}
function tokenize(source, options = {}) {
  const tokens = [];
  const src = preprocess(source, options);
  let cursorPosition = 0;
  let curlyBracketDepth = 0;
  const consumeWhile = (predicate) => {
    let str = "";
    while (predicate(src[cursorPosition])) {
      if (src[cursorPosition] === "\\") {
        ++cursorPosition;
        if (cursorPosition >= src.length) {
          throw new SyntaxError("Unexpected end of input");
        }
        const escaped = src[cursorPosition++];
        const unescaped = ESCAPE_CHARACTERS.get(escaped);
        if (unescaped === void 0) {
          throw new SyntaxError(`Unexpected escaped character: ${escaped}`);
        }
        str += unescaped;
        continue;
      }
      str += src[cursorPosition++];
      if (cursorPosition >= src.length) {
        throw new SyntaxError("Unexpected end of input");
      }
    }
    return str;
  };
  const stripTrailingWhitespace = () => {
    const lastToken = tokens.at(-1);
    if (lastToken && lastToken.type === TOKEN_TYPES.Text) {
      lastToken.value = lastToken.value.trimEnd();
      if (lastToken.value === "") {
        tokens.pop();
      }
    }
  };
  const skipLeadingWhitespace = () => {
    while (cursorPosition < src.length && isWhitespace(src[cursorPosition])) {
      ++cursorPosition;
    }
  };
  main:
    while (cursorPosition < src.length) {
      const lastTokenType = tokens.at(-1)?.type;
      if (lastTokenType === void 0 || lastTokenType === TOKEN_TYPES.CloseStatement || lastTokenType === TOKEN_TYPES.CloseExpression || lastTokenType === TOKEN_TYPES.Comment) {
        let text = "";
        while (cursorPosition < src.length && // Keep going until we hit the next Jinja statement or expression
        !(src[cursorPosition] === "{" && (src[cursorPosition + 1] === "%" || src[cursorPosition + 1] === "{" || src[cursorPosition + 1] === "#"))) {
          text += src[cursorPosition++];
        }
        if (text.length > 0) {
          tokens.push(new Token(text, TOKEN_TYPES.Text));
          continue;
        }
      }
      if (src[cursorPosition] === "{" && src[cursorPosition + 1] === "#") {
        cursorPosition += 2;
        const stripBefore = src[cursorPosition] === "-";
        if (stripBefore) {
          ++cursorPosition;
        }
        let comment = "";
        while (src[cursorPosition] !== "#" || src[cursorPosition + 1] !== "}") {
          if (cursorPosition + 2 >= src.length) {
            throw new SyntaxError("Missing end of comment tag");
          }
          comment += src[cursorPosition++];
        }
        const stripAfter = comment.endsWith("-");
        if (stripAfter) {
          comment = comment.slice(0, -1);
        }
        if (stripBefore) {
          stripTrailingWhitespace();
        }
        tokens.push(new Token(comment, TOKEN_TYPES.Comment));
        cursorPosition += 2;
        if (stripAfter) {
          skipLeadingWhitespace();
        }
        continue;
      }
      if (src.slice(cursorPosition, cursorPosition + 3) === "{%-") {
        stripTrailingWhitespace();
        tokens.push(new Token("{%", TOKEN_TYPES.OpenStatement));
        cursorPosition += 3;
        continue;
      }
      if (src.slice(cursorPosition, cursorPosition + 3) === "{{-") {
        stripTrailingWhitespace();
        tokens.push(new Token("{{", TOKEN_TYPES.OpenExpression));
        curlyBracketDepth = 0;
        cursorPosition += 3;
        continue;
      }
      consumeWhile(isWhitespace);
      if (src.slice(cursorPosition, cursorPosition + 3) === "-%}") {
        tokens.push(new Token("%}", TOKEN_TYPES.CloseStatement));
        cursorPosition += 3;
        skipLeadingWhitespace();
        continue;
      }
      if (src.slice(cursorPosition, cursorPosition + 3) === "-}}") {
        tokens.push(new Token("}}", TOKEN_TYPES.CloseExpression));
        cursorPosition += 3;
        skipLeadingWhitespace();
        continue;
      }
      const char = src[cursorPosition];
      if (char === "-" || char === "+") {
        const lastTokenType2 = tokens.at(-1)?.type;
        if (lastTokenType2 === TOKEN_TYPES.Text || lastTokenType2 === void 0) {
          throw new SyntaxError(`Unexpected character: ${char}`);
        }
        switch (lastTokenType2) {
          case TOKEN_TYPES.Identifier:
          case TOKEN_TYPES.NumericLiteral:
          case TOKEN_TYPES.StringLiteral:
          case TOKEN_TYPES.CloseParen:
          case TOKEN_TYPES.CloseSquareBracket:
            break;
          default: {
            ++cursorPosition;
            let num = consumeWhile(isInteger);
            if (num.length > 0 && src[cursorPosition] === "." && isInteger(src[cursorPosition + 1])) {
              ++cursorPosition;
              const frac = consumeWhile(isInteger);
              num = `${num}.${frac}`;
            }
            tokens.push(
              new Token(`${char}${num}`, num.length > 0 ? TOKEN_TYPES.NumericLiteral : TOKEN_TYPES.UnaryOperator)
            );
            continue;
          }
        }
      }
      for (const [seq, type] of ORDERED_MAPPING_TABLE) {
        if (seq === "}}" && curlyBracketDepth > 0) {
          continue;
        }
        const slice2 = src.slice(cursorPosition, cursorPosition + seq.length);
        if (slice2 === seq) {
          tokens.push(new Token(seq, type));
          if (type === TOKEN_TYPES.OpenExpression) {
            curlyBracketDepth = 0;
          } else if (type === TOKEN_TYPES.OpenCurlyBracket) {
            ++curlyBracketDepth;
          } else if (type === TOKEN_TYPES.CloseCurlyBracket) {
            --curlyBracketDepth;
          }
          cursorPosition += seq.length;
          continue main;
        }
      }
      if (char === "'" || char === '"') {
        ++cursorPosition;
        const str = consumeWhile((c) => c !== char);
        tokens.push(new Token(str, TOKEN_TYPES.StringLiteral));
        ++cursorPosition;
        continue;
      }
      if (isInteger(char)) {
        let num = consumeWhile(isInteger);
        if (tokens.at(-1)?.type !== TOKEN_TYPES.Dot && src[cursorPosition] === "." && isInteger(src[cursorPosition + 1])) {
          ++cursorPosition;
          const frac = consumeWhile(isInteger);
          num = `${num}.${frac}`;
        }
        tokens.push(new Token(num, TOKEN_TYPES.NumericLiteral));
        continue;
      }
      if (isWord(char)) {
        const word = consumeWhile(isWord);
        tokens.push(new Token(word, TOKEN_TYPES.Identifier));
        continue;
      }
      throw new SyntaxError(`Unexpected character: ${char}`);
    }
  return tokens;
}

// src/ast.ts
var Statement = class {
  type = "Statement";
};
var Program = class extends Statement {
  constructor(body) {
    super();
    this.body = body;
  }
  type = "Program";
};
var If = class extends Statement {
  constructor(test, body, alternate) {
    super();
    this.test = test;
    this.body = body;
    this.alternate = alternate;
  }
  type = "If";
};
var For = class extends Statement {
  constructor(loopvar, iterable, body, defaultBlock) {
    super();
    this.loopvar = loopvar;
    this.iterable = iterable;
    this.body = body;
    this.defaultBlock = defaultBlock;
  }
  type = "For";
};
var Break = class extends Statement {
  type = "Break";
};
var Continue = class extends Statement {
  type = "Continue";
};
var SetStatement = class extends Statement {
  constructor(assignee, value, body) {
    super();
    this.assignee = assignee;
    this.value = value;
    this.body = body;
  }
  type = "Set";
};
var Macro = class extends Statement {
  constructor(name, args, body) {
    super();
    this.name = name;
    this.args = args;
    this.body = body;
  }
  type = "Macro";
};
var Comment = class extends Statement {
  constructor(value) {
    super();
    this.value = value;
  }
  type = "Comment";
};
var Expression = class extends Statement {
  type = "Expression";
};
var MemberExpression = class extends Expression {
  constructor(object, property, computed) {
    super();
    this.object = object;
    this.property = property;
    this.computed = computed;
  }
  type = "MemberExpression";
};
var CallExpression = class extends Expression {
  constructor(callee, args) {
    super();
    this.callee = callee;
    this.args = args;
  }
  type = "CallExpression";
};
var Identifier = class extends Expression {
  /**
   * @param {string} value The name of the identifier
   */
  constructor(value) {
    super();
    this.value = value;
  }
  type = "Identifier";
};
var Literal = class extends Expression {
  constructor(value) {
    super();
    this.value = value;
  }
  type = "Literal";
};
var IntegerLiteral = class extends Literal {
  type = "IntegerLiteral";
};
var FloatLiteral = class extends Literal {
  type = "FloatLiteral";
};
var StringLiteral = class extends Literal {
  type = "StringLiteral";
};
var ArrayLiteral = class extends Literal {
  type = "ArrayLiteral";
};
var TupleLiteral = class extends Literal {
  type = "TupleLiteral";
};
var ObjectLiteral = class extends Literal {
  type = "ObjectLiteral";
};
var BinaryExpression = class extends Expression {
  constructor(operator, left, right) {
    super();
    this.operator = operator;
    this.left = left;
    this.right = right;
  }
  type = "BinaryExpression";
};
var FilterExpression = class extends Expression {
  constructor(operand, filter) {
    super();
    this.operand = operand;
    this.filter = filter;
  }
  type = "FilterExpression";
};
var FilterStatement = class extends Statement {
  constructor(filter, body) {
    super();
    this.filter = filter;
    this.body = body;
  }
  type = "FilterStatement";
};
var SelectExpression = class extends Expression {
  constructor(lhs, test) {
    super();
    this.lhs = lhs;
    this.test = test;
  }
  type = "SelectExpression";
};
var TestExpression = class extends Expression {
  constructor(operand, negate, test) {
    super();
    this.operand = operand;
    this.negate = negate;
    this.test = test;
  }
  type = "TestExpression";
};
var UnaryExpression = class extends Expression {
  constructor(operator, argument) {
    super();
    this.operator = operator;
    this.argument = argument;
  }
  type = "UnaryExpression";
};
var SliceExpression = class extends Expression {
  constructor(start = void 0, stop = void 0, step = void 0) {
    super();
    this.start = start;
    this.stop = stop;
    this.step = step;
  }
  type = "SliceExpression";
};
var KeywordArgumentExpression = class extends Expression {
  constructor(key, value) {
    super();
    this.key = key;
    this.value = value;
  }
  type = "KeywordArgumentExpression";
};
var SpreadExpression = class extends Expression {
  constructor(argument) {
    super();
    this.argument = argument;
  }
  type = "SpreadExpression";
};
var KeywordSpreadExpression = class extends Expression {
  constructor(argument) {
    super();
    this.argument = argument;
  }
  type = "KeywordSpreadExpression";
};
var CallStatement = class extends Statement {
  constructor(call, callerArgs, body) {
    super();
    this.call = call;
    this.callerArgs = callerArgs;
    this.body = body;
  }
  type = "CallStatement";
};
var Ternary = class extends Expression {
  constructor(condition, trueExpr, falseExpr) {
    super();
    this.condition = condition;
    this.trueExpr = trueExpr;
    this.falseExpr = falseExpr;
  }
  type = "Ternary";
};

// src/parser.ts
function parse(tokens) {
  const program = new Program([]);
  let current = 0;
  function expect(type, error) {
    const prev = tokens[current++];
    if (!prev || prev.type !== type) {
      throw new Error(`Parser Error: ${error}. ${prev.type} !== ${type}.`);
    }
    return prev;
  }
  function expectIdentifier(name) {
    if (!isIdentifier(name)) {
      throw new SyntaxError(`Expected ${name}`);
    }
    ++current;
  }
  function parseAny() {
    switch (tokens[current].type) {
      case TOKEN_TYPES.Comment:
        return new Comment(tokens[current++].value);
      case TOKEN_TYPES.Text:
        return parseText();
      case TOKEN_TYPES.OpenStatement:
        return parseJinjaStatement();
      case TOKEN_TYPES.OpenExpression:
        return parseJinjaExpression();
      default:
        throw new SyntaxError(`Unexpected token type: ${tokens[current].type}`);
    }
  }
  function is(...types) {
    return current + types.length <= tokens.length && types.every((type, i) => type === tokens[current + i].type);
  }
  function isStatement(...names) {
    return tokens[current]?.type === TOKEN_TYPES.OpenStatement && tokens[current + 1]?.type === TOKEN_TYPES.Identifier && names.includes(tokens[current + 1]?.value);
  }
  function isIdentifier(...names) {
    return current + names.length <= tokens.length && names.every((name, i) => tokens[current + i].type === "Identifier" && name === tokens[current + i].value);
  }
  function parseText() {
    return new StringLiteral(expect(TOKEN_TYPES.Text, "Expected text token").value);
  }
  function parseJinjaStatement() {
    expect(TOKEN_TYPES.OpenStatement, "Expected opening statement token");
    if (tokens[current].type !== TOKEN_TYPES.Identifier) {
      throw new SyntaxError(`Unknown statement, got ${tokens[current].type}`);
    }
    const name = tokens[current].value;
    let result;
    switch (name) {
      case "set":
        ++current;
        result = parseSetStatement();
        break;
      case "if":
        ++current;
        result = parseIfStatement();
        expect(TOKEN_TYPES.OpenStatement, "Expected {% token");
        expectIdentifier("endif");
        expect(TOKEN_TYPES.CloseStatement, "Expected %} token");
        break;
      case "macro":
        ++current;
        result = parseMacroStatement();
        expect(TOKEN_TYPES.OpenStatement, "Expected {% token");
        expectIdentifier("endmacro");
        expect(TOKEN_TYPES.CloseStatement, "Expected %} token");
        break;
      case "for":
        ++current;
        result = parseForStatement();
        expect(TOKEN_TYPES.OpenStatement, "Expected {% token");
        expectIdentifier("endfor");
        expect(TOKEN_TYPES.CloseStatement, "Expected %} token");
        break;
      case "call": {
        ++current;
        let callerArgs = null;
        if (is(TOKEN_TYPES.OpenParen)) {
          callerArgs = parseArgs("parameters");
        }
        const callee = parsePrimaryExpression();
        if (callee.type !== "Identifier") {
          throw new SyntaxError(`Expected identifier following call statement`);
        }
        const callArgs = parseArgs("call");
        expect(TOKEN_TYPES.CloseStatement, "Expected closing statement token");
        const body = [];
        while (!isStatement("endcall")) {
          body.push(parseAny());
        }
        expect(TOKEN_TYPES.OpenStatement, "Expected '{%'");
        expectIdentifier("endcall");
        expect(TOKEN_TYPES.CloseStatement, "Expected closing statement token");
        const callExpr = new CallExpression(callee, callArgs);
        result = new CallStatement(callExpr, callerArgs, body);
        break;
      }
      case "break":
        ++current;
        expect(TOKEN_TYPES.CloseStatement, "Expected closing statement token");
        result = new Break();
        break;
      case "continue":
        ++current;
        expect(TOKEN_TYPES.CloseStatement, "Expected closing statement token");
        result = new Continue();
        break;
      case "filter": {
        ++current;
        let filterNode = parsePrimaryExpression();
        if (filterNode instanceof Identifier && is(TOKEN_TYPES.OpenParen)) {
          filterNode = parseCallExpression(filterNode);
        }
        expect(TOKEN_TYPES.CloseStatement, "Expected closing statement token");
        const filterBody = [];
        while (!isStatement("endfilter")) {
          filterBody.push(parseAny());
        }
        expect(TOKEN_TYPES.OpenStatement, "Expected '{%'");
        expectIdentifier("endfilter");
        expect(TOKEN_TYPES.CloseStatement, "Expected '%}'");
        result = new FilterStatement(filterNode, filterBody);
        break;
      }
      default:
        throw new SyntaxError(`Unknown statement type: ${name}`);
    }
    return result;
  }
  function parseJinjaExpression() {
    expect(TOKEN_TYPES.OpenExpression, "Expected opening expression token");
    const result = parseExpression();
    expect(TOKEN_TYPES.CloseExpression, "Expected closing expression token");
    return result;
  }
  function parseSetStatement() {
    const left = parseExpressionSequence();
    let value = null;
    const body = [];
    if (is(TOKEN_TYPES.Equals)) {
      ++current;
      value = parseExpressionSequence();
    } else {
      expect(TOKEN_TYPES.CloseStatement, "Expected %} token");
      while (!isStatement("endset")) {
        body.push(parseAny());
      }
      expect(TOKEN_TYPES.OpenStatement, "Expected {% token");
      expectIdentifier("endset");
    }
    expect(TOKEN_TYPES.CloseStatement, "Expected closing statement token");
    return new SetStatement(left, value, body);
  }
  function parseIfStatement() {
    const test = parseExpression();
    expect(TOKEN_TYPES.CloseStatement, "Expected closing statement token");
    const body = [];
    const alternate = [];
    while (!isStatement("elif", "else", "endif")) {
      body.push(parseAny());
    }
    if (isStatement("elif")) {
      ++current;
      ++current;
      const result = parseIfStatement();
      alternate.push(result);
    } else if (isStatement("else")) {
      ++current;
      ++current;
      expect(TOKEN_TYPES.CloseStatement, "Expected closing statement token");
      while (!isStatement("endif")) {
        alternate.push(parseAny());
      }
    }
    return new If(test, body, alternate);
  }
  function parseMacroStatement() {
    const name = parsePrimaryExpression();
    if (name.type !== "Identifier") {
      throw new SyntaxError(`Expected identifier following macro statement`);
    }
    const args = parseArgs("parameters");
    expect(TOKEN_TYPES.CloseStatement, "Expected closing statement token");
    const body = [];
    while (!isStatement("endmacro")) {
      body.push(parseAny());
    }
    return new Macro(name, args, body);
  }
  function parseExpressionSequence(primary = false) {
    const fn = primary ? parsePrimaryExpression : parseExpression;
    const expressions = [fn()];
    const isTuple = is(TOKEN_TYPES.Comma);
    while (isTuple) {
      ++current;
      expressions.push(fn());
      if (!is(TOKEN_TYPES.Comma)) {
        break;
      }
    }
    return isTuple ? new TupleLiteral(expressions) : expressions[0];
  }
  function parseForStatement() {
    const loopVariable = parseExpressionSequence(true);
    if (!(loopVariable instanceof Identifier || loopVariable instanceof TupleLiteral)) {
      throw new SyntaxError(`Expected identifier/tuple for the loop variable, got ${loopVariable.type} instead`);
    }
    if (!isIdentifier("in")) {
      throw new SyntaxError("Expected `in` keyword following loop variable");
    }
    ++current;
    const iterable = parseExpression();
    expect(TOKEN_TYPES.CloseStatement, "Expected closing statement token");
    const body = [];
    while (!isStatement("endfor", "else")) {
      body.push(parseAny());
    }
    const alternative = [];
    if (isStatement("else")) {
      ++current;
      ++current;
      expect(TOKEN_TYPES.CloseStatement, "Expected closing statement token");
      while (!isStatement("endfor")) {
        alternative.push(parseAny());
      }
    }
    return new For(loopVariable, iterable, body, alternative);
  }
  function parseExpression() {
    return parseIfExpression();
  }
  function parseIfExpression() {
    const a = parseLogicalOrExpression();
    if (isIdentifier("if")) {
      ++current;
      const test = parseLogicalOrExpression();
      if (isIdentifier("else")) {
        ++current;
        const falseExpr = parseIfExpression();
        return new Ternary(test, a, falseExpr);
      } else {
        return new SelectExpression(a, test);
      }
    }
    return a;
  }
  function parseLogicalOrExpression() {
    let left = parseLogicalAndExpression();
    while (isIdentifier("or")) {
      const operator = tokens[current];
      ++current;
      const right = parseLogicalAndExpression();
      left = new BinaryExpression(operator, left, right);
    }
    return left;
  }
  function parseLogicalAndExpression() {
    let left = parseLogicalNegationExpression();
    while (isIdentifier("and")) {
      const operator = tokens[current];
      ++current;
      const right = parseLogicalNegationExpression();
      left = new BinaryExpression(operator, left, right);
    }
    return left;
  }
  function parseLogicalNegationExpression() {
    let right;
    while (isIdentifier("not")) {
      const operator = tokens[current];
      ++current;
      const arg = parseLogicalNegationExpression();
      right = new UnaryExpression(operator, arg);
    }
    return right ?? parseComparisonExpression();
  }
  function parseComparisonExpression() {
    let left = parseAdditiveExpression();
    while (true) {
      let operator;
      if (isIdentifier("not", "in")) {
        operator = new Token("not in", TOKEN_TYPES.Identifier);
        current += 2;
      } else if (isIdentifier("in")) {
        operator = tokens[current++];
      } else if (is(TOKEN_TYPES.ComparisonBinaryOperator)) {
        operator = tokens[current++];
      } else {
        break;
      }
      const right = parseAdditiveExpression();
      left = new BinaryExpression(operator, left, right);
    }
    return left;
  }
  function parseAdditiveExpression() {
    let left = parseMultiplicativeExpression();
    while (is(TOKEN_TYPES.AdditiveBinaryOperator)) {
      const operator = tokens[current];
      ++current;
      const right = parseMultiplicativeExpression();
      left = new BinaryExpression(operator, left, right);
    }
    return left;
  }
  function parseCallMemberExpression() {
    const member = parseMemberExpression(parsePrimaryExpression());
    if (is(TOKEN_TYPES.OpenParen)) {
      return parseCallExpression(member);
    }
    return member;
  }
  function parseCallExpression(callee) {
    let expression = new CallExpression(callee, parseArgs("call"));
    expression = parseMemberExpression(expression);
    if (is(TOKEN_TYPES.OpenParen)) {
      expression = parseCallExpression(expression);
    }
    return expression;
  }
  function parseArgs(mode) {
    expect(TOKEN_TYPES.OpenParen, "Expected opening parenthesis for arguments list");
    const args = parseArgumentsList(mode);
    expect(TOKEN_TYPES.CloseParen, "Expected closing parenthesis for arguments list");
    return args;
  }
  function parseArgumentsList(mode) {
    const args = [];
    const parameterNames = /* @__PURE__ */ new Set();
    let sawKeywordOrDefault = false;
    let sawSpreadArgument = false;
    while (!is(TOKEN_TYPES.CloseParen)) {
      const isKeywordSpread = is(TOKEN_TYPES.ExponentiationBinaryOperator);
      const isPositionalSpread = is(TOKEN_TYPES.MultiplicativeBinaryOperator) && tokens[current].value === "*";
      if (mode === "parameters" && (isKeywordSpread || isPositionalSpread)) {
        throw new SyntaxError("Argument unpacking is not allowed in parameter declarations");
      }
      if (isKeywordSpread) {
        ++current;
        args.push(new KeywordSpreadExpression(parseExpression()));
        if (is(TOKEN_TYPES.Comma)) {
          ++current;
        }
        if (!is(TOKEN_TYPES.CloseParen)) {
          throw new SyntaxError("Expected closing parenthesis: `**` must be applied to the final argument");
        }
        break;
      }
      let argument;
      if (isPositionalSpread) {
        if (sawSpreadArgument) {
          throw new SyntaxError("Only one `*` argument unpacking is allowed");
        }
        sawSpreadArgument = true;
        ++current;
        const expr = parseExpression();
        argument = new SpreadExpression(expr);
      } else {
        argument = parseExpression();
        if (is(TOKEN_TYPES.Equals)) {
          ++current;
          if (!(argument instanceof Identifier)) {
            throw new SyntaxError(
              mode === "parameters" ? "Expected identifier for parameter declaration" : "Expected identifier for keyword argument"
            );
          }
          const value = parseExpression();
          argument = new KeywordArgumentExpression(argument, value);
        }
        if (mode === "parameters") {
          if (!(argument instanceof Identifier || argument instanceof KeywordArgumentExpression)) {
            throw new SyntaxError("Expected identifier for parameter declaration");
          }
          const parameterName = argument instanceof Identifier ? argument.value : argument.key.value;
          if (parameterNames.has(parameterName)) {
            throw new SyntaxError(`Duplicate parameter name: ${parameterName}`);
          }
          parameterNames.add(parameterName);
        }
        if (argument instanceof KeywordArgumentExpression) {
          sawKeywordOrDefault = true;
        } else if (sawKeywordOrDefault) {
          throw new SyntaxError(
            mode === "call" ? "Positional arguments must come before keyword arguments" : "Non-default argument follows default argument"
          );
        } else if (sawSpreadArgument) {
          throw new SyntaxError("Positional arguments must not follow `*` argument unpacking");
        }
      }
      args.push(argument);
      if (is(TOKEN_TYPES.Comma)) {
        ++current;
      }
    }
    return args;
  }
  function parseMemberExpressionArgumentsList() {
    const slices = [];
    let isSlice = false;
    while (!is(TOKEN_TYPES.CloseSquareBracket)) {
      if (is(TOKEN_TYPES.Colon)) {
        slices.push(void 0);
        ++current;
        isSlice = true;
      } else {
        slices.push(parseExpression());
        if (is(TOKEN_TYPES.Colon)) {
          ++current;
          isSlice = true;
        }
      }
    }
    if (slices.length === 0) {
      throw new SyntaxError(`Expected at least one argument for member/slice expression`);
    }
    if (isSlice) {
      if (slices.length > 3) {
        throw new SyntaxError(`Expected 0-3 arguments for slice expression`);
      }
      return new SliceExpression(...slices);
    }
    return slices[0];
  }
  function parseMemberExpression(object) {
    while (is(TOKEN_TYPES.Dot) || is(TOKEN_TYPES.OpenSquareBracket)) {
      const operator = tokens[current];
      ++current;
      let property;
      const computed = operator.type === TOKEN_TYPES.OpenSquareBracket;
      if (computed) {
        property = parseMemberExpressionArgumentsList();
        expect(TOKEN_TYPES.CloseSquareBracket, "Expected closing square bracket");
      } else {
        property = parsePrimaryExpression();
        if (property.type !== "Identifier" && property.type !== "IntegerLiteral") {
          throw new SyntaxError(`Expected identifier or integer following dot operator`);
        }
      }
      object = new MemberExpression(object, property, computed);
    }
    return object;
  }
  function parseMultiplicativeExpression() {
    let left = parsePowerExpression();
    while (is(TOKEN_TYPES.MultiplicativeBinaryOperator)) {
      const operator = tokens[current++];
      const right = parsePowerExpression();
      left = new BinaryExpression(operator, left, right);
    }
    return left;
  }
  function parsePowerExpression() {
    let left = parseTestExpression();
    while (is(TOKEN_TYPES.ExponentiationBinaryOperator)) {
      const operator = tokens[current++];
      const right = parseTestExpression();
      left = new BinaryExpression(operator, left, right);
    }
    return left;
  }
  function parseTestExpression() {
    let operand = parseFilterExpression();
    while (isIdentifier("is")) {
      ++current;
      const negate = isIdentifier("not");
      if (negate) {
        ++current;
      }
      const filter = parsePrimaryExpression();
      if (!(filter instanceof Identifier)) {
        throw new SyntaxError(`Expected identifier for the test`);
      }
      operand = new TestExpression(operand, negate, filter);
    }
    return operand;
  }
  function parseFilterExpression() {
    let operand = parseUnarySignExpression();
    while (is(TOKEN_TYPES.Pipe)) {
      ++current;
      let filter = parsePrimaryExpression();
      if (!(filter instanceof Identifier)) {
        throw new SyntaxError(`Expected identifier for the filter`);
      }
      if (is(TOKEN_TYPES.OpenParen)) {
        filter = parseCallExpression(filter);
      }
      operand = new FilterExpression(operand, filter);
    }
    return operand;
  }
  function parseUnarySignExpression() {
    const token = tokens[current];
    if (token && (token.type === TOKEN_TYPES.UnaryOperator || token.type === TOKEN_TYPES.AdditiveBinaryOperator) && (token.value === "-" || token.value === "+")) {
      const operator = tokens[current++];
      const argument = parseUnarySignExpression();
      return new UnaryExpression(operator, argument);
    }
    return parseCallMemberExpression();
  }
  function parsePrimaryExpression() {
    const token = tokens[current++];
    switch (token.type) {
      case TOKEN_TYPES.NumericLiteral: {
        const num = token.value;
        return num.includes(".") ? new FloatLiteral(Number(num)) : new IntegerLiteral(Number(num));
      }
      case TOKEN_TYPES.StringLiteral: {
        let value = token.value;
        while (is(TOKEN_TYPES.StringLiteral)) {
          value += tokens[current++].value;
        }
        return new StringLiteral(value);
      }
      case TOKEN_TYPES.Identifier:
        return new Identifier(token.value);
      case TOKEN_TYPES.OpenParen: {
        const expression = parseExpressionSequence();
        expect(TOKEN_TYPES.CloseParen, "Expected closing parenthesis, got ${tokens[current].type} instead.");
        return expression;
      }
      case TOKEN_TYPES.OpenSquareBracket: {
        const values = [];
        while (!is(TOKEN_TYPES.CloseSquareBracket)) {
          values.push(parseExpression());
          if (is(TOKEN_TYPES.Comma)) {
            ++current;
          }
        }
        ++current;
        return new ArrayLiteral(values);
      }
      case TOKEN_TYPES.OpenCurlyBracket: {
        const values = /* @__PURE__ */ new Map();
        while (!is(TOKEN_TYPES.CloseCurlyBracket)) {
          const key = parseExpression();
          expect(TOKEN_TYPES.Colon, "Expected colon between key and value in object literal");
          const value = parseExpression();
          values.set(key, value);
          if (is(TOKEN_TYPES.Comma)) {
            ++current;
          }
        }
        ++current;
        return new ObjectLiteral(values);
      }
      default:
        throw new SyntaxError(`Unexpected token: ${token.type}`);
    }
  }
  while (current < tokens.length) {
    program.body.push(parseAny());
  }
  return program;
}

// src/utils.ts
function range(start, stop, step = 1) {
  if (stop === void 0) {
    stop = start;
    start = 0;
  }
  if (step === 0) {
    throw new Error("range() step must not be zero");
  }
  const result = [];
  if (step > 0) {
    for (let i = start; i < stop; i += step) {
      result.push(i);
    }
  } else {
    for (let i = start; i > stop; i += step) {
      result.push(i);
    }
  }
  return result;
}
function slice(array, start, stop, step = 1) {
  const direction = Math.sign(step);
  if (direction >= 0) {
    start = (start ??= 0) < 0 ? Math.max(array.length + start, 0) : Math.min(start, array.length);
    stop = (stop ??= array.length) < 0 ? Math.max(array.length + stop, 0) : Math.min(stop, array.length);
  } else {
    start = (start ??= array.length - 1) < 0 ? Math.max(array.length + start, -1) : Math.min(start, array.length - 1);
    stop = (stop ??= -1) < -1 ? Math.max(array.length + stop, -1) : Math.min(stop, array.length - 1);
  }
  const result = [];
  for (let i = start; direction * i < direction * stop; i += step) {
    result.push(array[i]);
  }
  return result;
}
function titleCase(value) {
  return value.replace(/\b\w/g, (c) => c.toUpperCase());
}
function strftime_now(format2) {
  return strftime(/* @__PURE__ */ new Date(), format2);
}
function strftime(date, format2) {
  const monthFormatterLong = new Intl.DateTimeFormat(void 0, { month: "long" });
  const monthFormatterShort = new Intl.DateTimeFormat(void 0, { month: "short" });
  const pad2 = (n) => n < 10 ? "0" + n : n.toString();
  return format2.replace(/%[YmdbBHM%]/g, (token) => {
    switch (token) {
      case "%Y":
        return date.getFullYear().toString();
      case "%m":
        return pad2(date.getMonth() + 1);
      case "%d":
        return pad2(date.getDate());
      case "%b":
        return monthFormatterShort.format(date);
      case "%B":
        return monthFormatterLong.format(date);
      case "%H":
        return pad2(date.getHours());
      case "%M":
        return pad2(date.getMinutes());
      case "%%":
        return "%";
      default:
        return token;
    }
  });
}
function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function replace(str, oldvalue, newvalue, count) {
  if (count === 0) {
    return str;
  }
  let remaining = count == null || count < 0 ? Infinity : count;
  const pattern = oldvalue.length === 0 ? new RegExp("(?=)", "gu") : new RegExp(escapeRegExp(oldvalue), "gu");
  return str.replaceAll(pattern, (match) => {
    if (remaining > 0) {
      --remaining;
      return newvalue;
    }
    return match;
  });
}

// src/runtime.ts
var BreakControl = class extends Error {
};
var ContinueControl = class extends Error {
};
var EMPTY_BUILTINS = /* @__PURE__ */ new Map();
var RuntimeValue = class {
  type = "RuntimeValue";
  value;
  /**
   * A collection of built-in functions for this type.
   */
  get builtins() {
    return EMPTY_BUILTINS;
  }
  /**
   * Creates a new RuntimeValue.
   */
  constructor(value = void 0) {
    this.value = value;
  }
  /**
   * Determines truthiness or falsiness of the runtime value.
   * This function should be overridden by subclasses if it has custom truthiness criteria.
   * @returns {BooleanValue} BooleanValue(true) if the value is truthy, BooleanValue(false) otherwise.
   */
  __bool__() {
    return new BooleanValue(!!this.value);
  }
  toString() {
    return String(this.value);
  }
};
var IntegerValue = class extends RuntimeValue {
  type = "IntegerValue";
};
var FloatValue = class extends RuntimeValue {
  type = "FloatValue";
  toString() {
    if (Object.is(this.value, -0)) {
      return "-0.0";
    }
    return this.value % 1 === 0 ? this.value.toFixed(1) : this.value.toString();
  }
};
var StringValue = class extends RuntimeValue {
  type = "StringValue";
  _builtins;
  get builtins() {
    return this._builtins ??= /* @__PURE__ */ new Map([
      [
        "upper",
        new FunctionValue(() => {
          return new StringValue(this.value.toUpperCase());
        })
      ],
      [
        "lower",
        new FunctionValue(() => {
          return new StringValue(this.value.toLowerCase());
        })
      ],
      [
        "strip",
        new FunctionValue(() => {
          return new StringValue(this.value.trim());
        })
      ],
      [
        "title",
        new FunctionValue(() => {
          return new StringValue(titleCase(this.value));
        })
      ],
      [
        "capitalize",
        new FunctionValue(() => {
          return new StringValue(this.value.charAt(0).toUpperCase() + this.value.slice(1));
        })
      ],
      ["length", new IntegerValue(this.value.length)],
      [
        "rstrip",
        new FunctionValue(() => {
          return new StringValue(this.value.trimEnd());
        })
      ],
      [
        "lstrip",
        new FunctionValue(() => {
          return new StringValue(this.value.trimStart());
        })
      ],
      [
        "startswith",
        new FunctionValue((args) => {
          if (args.length === 0) {
            throw new Error("startswith() requires at least one argument");
          }
          const pattern = args[0];
          if (pattern instanceof StringValue) {
            return new BooleanValue(this.value.startsWith(pattern.value));
          } else if (pattern instanceof ArrayValue) {
            for (const item of pattern.value) {
              if (!(item instanceof StringValue)) {
                throw new Error("startswith() tuple elements must be strings");
              }
              if (this.value.startsWith(item.value)) {
                return new BooleanValue(true);
              }
            }
            return new BooleanValue(false);
          }
          throw new Error("startswith() argument must be a string or tuple of strings");
        })
      ],
      [
        "endswith",
        new FunctionValue((args) => {
          if (args.length === 0) {
            throw new Error("endswith() requires at least one argument");
          }
          const pattern = args[0];
          if (pattern instanceof StringValue) {
            return new BooleanValue(this.value.endsWith(pattern.value));
          } else if (pattern instanceof ArrayValue) {
            for (const item of pattern.value) {
              if (!(item instanceof StringValue)) {
                throw new Error("endswith() tuple elements must be strings");
              }
              if (this.value.endsWith(item.value)) {
                return new BooleanValue(true);
              }
            }
            return new BooleanValue(false);
          }
          throw new Error("endswith() argument must be a string or tuple of strings");
        })
      ],
      [
        "split",
        // follows Python's `str.split(sep=None, maxsplit=-1)` function behavior
        // https://docs.python.org/3.13/library/stdtypes.html#str.split
        new FunctionValue((args) => {
          const sep = args[0] ?? new NullValue();
          if (!(sep instanceof StringValue || sep instanceof NullValue)) {
            throw new Error("sep argument must be a string or null");
          }
          const maxsplit = args[1] ?? new IntegerValue(-1);
          if (!(maxsplit instanceof IntegerValue)) {
            throw new Error("maxsplit argument must be a number");
          }
          let result = [];
          if (sep instanceof NullValue) {
            const text = this.value.trimStart();
            for (const { 0: match, index } of text.matchAll(/\S+/g)) {
              if (maxsplit.value !== -1 && result.length >= maxsplit.value && index !== void 0) {
                result.push(match + text.slice(index + match.length));
                break;
              }
              result.push(match);
            }
          } else {
            if (sep.value === "") {
              throw new Error("empty separator");
            }
            result = this.value.split(sep.value);
            if (maxsplit.value !== -1 && result.length > maxsplit.value) {
              result.push(result.splice(maxsplit.value).join(sep.value));
            }
          }
          return new ArrayValue(result.map((part) => new StringValue(part)));
        })
      ],
      [
        "replace",
        new FunctionValue((args) => {
          if (args.length < 2) {
            throw new Error("replace() requires at least two arguments");
          }
          const oldValue = args[0];
          const newValue = args[1];
          if (!(oldValue instanceof StringValue && newValue instanceof StringValue)) {
            throw new Error("replace() arguments must be strings");
          }
          let count;
          if (args.length > 2) {
            if (args[2].type === "KeywordArgumentsValue") {
              count = args[2].value.get("count") ?? new NullValue();
            } else {
              count = args[2];
            }
          } else {
            count = new NullValue();
          }
          if (!(count instanceof IntegerValue || count instanceof NullValue)) {
            throw new Error("replace() count argument must be a number or null");
          }
          return new StringValue(replace(this.value, oldValue.value, newValue.value, count.value));
        })
      ]
    ]);
  }
};
var BooleanValue = class extends RuntimeValue {
  type = "BooleanValue";
};
var NON_ASCII_CHARS = /[\x7f-\uffff]/g;
function makeAsciiSafe(str) {
  return str.replace(NON_ASCII_CHARS, (char) => "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0"));
}
function toJSON(input, options = {}, depth = 0, convertUndefinedToNull = true) {
  const { indent = null, ensureAscii = false, separators = null, sortKeys = false } = options;
  let itemSeparator;
  let keySeparator;
  if (separators) {
    [itemSeparator, keySeparator] = separators;
  } else if (indent) {
    itemSeparator = ",";
    keySeparator = ": ";
  } else {
    itemSeparator = ", ";
    keySeparator = ": ";
  }
  switch (input.type) {
    case "NullValue":
      return "null";
    case "UndefinedValue":
      return convertUndefinedToNull ? "null" : "undefined";
    case "IntegerValue":
    case "FloatValue":
    case "BooleanValue":
      return JSON.stringify(input.value);
    case "StringValue": {
      let result = JSON.stringify(input.value);
      if (ensureAscii) {
        result = makeAsciiSafe(result);
      }
      return result;
    }
    case "ArrayValue":
    case "NamespaceValue":
    case "ObjectValue": {
      const indentValue = indent ? " ".repeat(indent) : "";
      const basePadding = "\n" + indentValue.repeat(depth);
      const childrenPadding = basePadding + indentValue;
      if (input.type === "ArrayValue") {
        const core = input.value.map((x) => toJSON(x, options, depth + 1, convertUndefinedToNull));
        return indent ? `[${childrenPadding}${core.join(`${itemSeparator}${childrenPadding}`)}${basePadding}]` : `[${core.join(itemSeparator)}]`;
      } else {
        let entries = Array.from(input.value.entries());
        if (sortKeys) {
          entries = entries.sort(([a], [b]) => a.localeCompare(b));
        }
        const core = entries.map(([key, value]) => {
          let keyStr = JSON.stringify(key);
          if (ensureAscii) {
            keyStr = makeAsciiSafe(keyStr);
          }
          const v = `${keyStr}${keySeparator}${toJSON(value, options, depth + 1, convertUndefinedToNull)}`;
          return indent ? `${childrenPadding}${v}` : v;
        });
        return indent ? `{${core.join(itemSeparator)}${basePadding}}` : `{${core.join(itemSeparator)}}`;
      }
    }
    default:
      throw new Error(`Cannot convert to JSON: ${input.type}`);
  }
}
var ObjectValue = class extends RuntimeValue {
  type = "ObjectValue";
  _builtins;
  /**
   * NOTE: necessary to override since all JavaScript arrays are considered truthy,
   * while only non-empty Python arrays are consider truthy.
   *
   * e.g.,
   *  - JavaScript:  {} && 5 -> 5
   *  - Python:      {} and 5 -> {}
   */
  __bool__() {
    return new BooleanValue(this.value.size > 0);
  }
  get builtins() {
    return this._builtins ??= /* @__PURE__ */ new Map([
      [
        "get",
        new FunctionValue(([key, defaultValue]) => {
          if (!(key instanceof StringValue)) {
            throw new Error(`Object key must be a string: got ${key.type}`);
          }
          return this.value.get(key.value) ?? defaultValue ?? new NullValue();
        })
      ],
      ["items", new FunctionValue(() => this.items())],
      ["keys", new FunctionValue(() => this.keys())],
      ["values", new FunctionValue(() => this.values())],
      [
        "dictsort",
        new FunctionValue((args) => {
          let kwargs = /* @__PURE__ */ new Map();
          const positionalArgs = args.filter((arg) => {
            if (arg instanceof KeywordArgumentsValue) {
              kwargs = arg.value;
              return false;
            }
            return true;
          });
          const caseSensitive = positionalArgs.at(0) ?? kwargs.get("case_sensitive") ?? new BooleanValue(false);
          if (!(caseSensitive instanceof BooleanValue)) {
            throw new Error("case_sensitive must be a boolean");
          }
          const by = positionalArgs.at(1) ?? kwargs.get("by") ?? new StringValue("key");
          if (!(by instanceof StringValue)) {
            throw new Error("by must be a string");
          }
          if (!["key", "value"].includes(by.value)) {
            throw new Error("by must be either 'key' or 'value'");
          }
          const reverse = positionalArgs.at(2) ?? kwargs.get("reverse") ?? new BooleanValue(false);
          if (!(reverse instanceof BooleanValue)) {
            throw new Error("reverse must be a boolean");
          }
          const items = Array.from(this.value.entries()).map(([key, value]) => new ArrayValue([new StringValue(key), value])).sort((a, b) => {
            const index = by.value === "key" ? 0 : 1;
            const aVal = a.value[index];
            const bVal = b.value[index];
            const result = compareRuntimeValues(aVal, bVal, caseSensitive.value);
            return reverse.value ? -result : result;
          });
          return new ArrayValue(items);
        })
      ]
    ]);
  }
  items() {
    return new ArrayValue(
      Array.from(this.value.entries()).map(([key, value]) => new ArrayValue([new StringValue(key), value]))
    );
  }
  keys() {
    return new ArrayValue(Array.from(this.value.keys()).map((key) => new StringValue(key)));
  }
  values() {
    return new ArrayValue(Array.from(this.value.values()));
  }
  toString() {
    return toJSON(this, {}, 0, false);
  }
};
var KeywordArgumentsValue = class extends ObjectValue {
  type = "KeywordArgumentsValue";
};
var NamespaceValue = class extends RuntimeValue {
  type = "NamespaceValue";
  toString() {
    return toJSON(this, {}, 0, false);
  }
};
var ArrayValue = class extends RuntimeValue {
  type = "ArrayValue";
  _builtins;
  get builtins() {
    return this._builtins ??= /* @__PURE__ */ new Map([["length", new IntegerValue(this.value.length)]]);
  }
  /**
   * NOTE: necessary to override since all JavaScript arrays are considered truthy,
   * while only non-empty Python arrays are consider truthy.
   *
   * e.g.,
   *  - JavaScript:  [] && 5 -> 5
   *  - Python:      [] and 5 -> []
   */
  __bool__() {
    return new BooleanValue(this.value.length > 0);
  }
  toString() {
    return toJSON(this, {}, 0, false);
  }
};
var TupleValue = class extends ArrayValue {
  type = "TupleValue";
};
var FunctionValue = class extends RuntimeValue {
  type = "FunctionValue";
};
var NullValue = class extends RuntimeValue {
  type = "NullValue";
};
var UndefinedValue = class extends RuntimeValue {
  type = "UndefinedValue";
};
function normalizeNamespaceEntry(pair) {
  let values;
  if (pair instanceof ArrayValue) {
    values = pair.value;
  } else if (pair instanceof StringValue) {
    values = Array.from(pair.value, (char) => new StringValue(char));
  }
  if (!values || values.length !== 2) {
    throw new Error("namespace expected an object or an iterable of [key, value] pairs");
  }
  const [key, value] = values;
  if (!(key instanceof StringValue)) {
    throw new Error("namespace keys must be strings");
  }
  return [key, value];
}
var _Environment = class {
  constructor(parent) {
    this.parent = parent;
  }
  /**
   * The variables declared in this environment.
   */
  variables = /* @__PURE__ */ new Map([
    [
      "namespace",
      new FunctionValue((args) => {
        const positional = args.slice();
        let kwargs;
        if (positional.at(-1) instanceof KeywordArgumentsValue) {
          kwargs = positional.pop();
        }
        if (positional.length > 1) {
          throw new Error(`namespace expected at most 1 argument, got ${positional.length}`);
        }
        const entries = /* @__PURE__ */ new Map();
        if (positional.length === 1) {
          const source = positional[0];
          if (source instanceof ObjectValue) {
            for (const [key, value] of source.value) {
              entries.set(key, value);
            }
          } else if (source instanceof ArrayValue) {
            for (const pair of source.value) {
              const [key, value] = normalizeNamespaceEntry(pair);
              entries.set(key.value, value);
            }
          } else {
            throw new Error(`'${source.type}' object is not iterable`);
          }
        }
        if (kwargs) {
          for (const [key, value] of kwargs.value) {
            entries.set(key, value);
          }
        }
        return new NamespaceValue(entries);
      })
    ]
  ]);
  tests = _Environment.TESTS;
  /**
   * Set the value of a variable in the current environment.
   */
  set(name, value) {
    return this.declareVariable(name, convertToRuntimeValues(value));
  }
  declareVariable(name, value) {
    if (this.variables.has(name)) {
      throw new SyntaxError(`Variable already declared: ${name}`);
    }
    this.variables.set(name, value);
    return value;
  }
  // private assignVariable(name: string, value: AnyRuntimeValue): AnyRuntimeValue {
  // 	const env = this.resolve(name);
  // 	env.variables.set(name, value);
  // 	return value;
  // }
  /**
   * Set variable in the current scope.
   * See https://jinja.palletsprojects.com/en/3.0.x/templates/#assignments for more information.
   */
  setVariable(name, value) {
    this.variables.set(name, value);
    return value;
  }
  /**
   * Resolve the environment in which the variable is declared.
   * @param {string} name The name of the variable.
   * @returns {Environment} The environment in which the variable is declared.
   */
  resolve(name) {
    if (this.variables.has(name)) {
      return this;
    }
    if (this.parent) {
      return this.parent.resolve(name);
    }
    throw new Error(`Unknown variable: ${name}`);
  }
  lookupVariable(name) {
    try {
      return this.resolve(name).variables.get(name) ?? new UndefinedValue();
    } catch {
      return new UndefinedValue();
    }
  }
};
var Environment = _Environment;
/**
 * The tests available in this environment.
 */
__publicField(Environment, "TESTS", /* @__PURE__ */ new Map([
  ["boolean", (operand) => operand.type === "BooleanValue"],
  ["callable", (operand) => operand instanceof FunctionValue],
  [
    "odd",
    (operand) => {
      if (!(operand instanceof IntegerValue)) {
        throw new Error(`cannot odd on ${operand.type}`);
      }
      return operand.value % 2 !== 0;
    }
  ],
  [
    "even",
    (operand) => {
      if (!(operand instanceof IntegerValue)) {
        throw new Error(`cannot even on ${operand.type}`);
      }
      return operand.value % 2 === 0;
    }
  ],
  ["false", (operand) => operand.type === "BooleanValue" && !operand.value],
  ["true", (operand) => operand.type === "BooleanValue" && operand.value],
  ["none", (operand) => operand.type === "NullValue"],
  ["string", (operand) => operand.type === "StringValue"],
  ["number", (operand) => operand instanceof IntegerValue || operand instanceof FloatValue],
  ["integer", (operand) => operand instanceof IntegerValue],
  ["iterable", (operand) => operand.type === "ArrayValue" || operand.type === "StringValue"],
  ["mapping", (operand) => operand instanceof ObjectValue],
  [
    "sequence",
    (operand) => operand instanceof ArrayValue || operand instanceof ObjectValue || operand instanceof StringValue
  ],
  [
    "lower",
    (operand) => {
      const str = operand.value;
      return operand.type === "StringValue" && str === str.toLowerCase();
    }
  ],
  [
    "upper",
    (operand) => {
      const str = operand.value;
      return operand.type === "StringValue" && str === str.toUpperCase();
    }
  ],
  ["none", (operand) => operand.type === "NullValue"],
  ["defined", (operand) => operand.type !== "UndefinedValue"],
  ["undefined", (operand) => operand.type === "UndefinedValue"],
  ["equalto", (a, b) => a.value === b.value],
  ["eq", (a, b) => a.value === b.value]
]));
function setupGlobals(env) {
  env.set("false", false);
  env.set("true", true);
  env.set("none", null);
  env.set("raise_exception", (args) => {
    throw new Error(args);
  });
  env.set("range", range);
  env.set("strftime_now", strftime_now);
  env.set("True", true);
  env.set("False", false);
  env.set("None", null);
}
function isAttributeContainer(value) {
  return value instanceof ObjectValue || value instanceof NamespaceValue;
}
function isNumericLikeValue(value) {
  return value instanceof IntegerValue || value instanceof FloatValue || value instanceof BooleanValue;
}
function getNumericValue(value) {
  return value instanceof BooleanValue ? Number(value.value) : value.value;
}
function getAttributeValue(item, attributePath) {
  const parts = attributePath.split(".");
  let value = item;
  for (const part of parts) {
    if (isAttributeContainer(value)) {
      value = value.value.get(part) ?? new UndefinedValue();
    } else if (value instanceof ArrayValue) {
      const index = parseInt(part, 10);
      if (!isNaN(index) && index >= 0 && index < value.value.length) {
        value = value.value[index];
      } else {
        return new UndefinedValue();
      }
    } else {
      return new UndefinedValue();
    }
  }
  return value;
}
function compareRuntimeValues(a, b, caseSensitive = false) {
  if (a instanceof NullValue && b instanceof NullValue) {
    return 0;
  }
  if (a instanceof NullValue || b instanceof NullValue) {
    throw new Error(`Cannot compare ${a.type} with ${b.type}`);
  }
  if (a instanceof UndefinedValue && b instanceof UndefinedValue) {
    return 0;
  }
  if (a instanceof UndefinedValue || b instanceof UndefinedValue) {
    throw new Error(`Cannot compare ${a.type} with ${b.type}`);
  }
  if (isNumericLikeValue(a) && isNumericLikeValue(b)) {
    const aNum = getNumericValue(a);
    const bNum = getNumericValue(b);
    return aNum < bNum ? -1 : aNum > bNum ? 1 : 0;
  }
  if (a.type !== b.type) {
    throw new Error(`Cannot compare different types: ${a.type} and ${b.type}`);
  }
  switch (a.type) {
    case "StringValue": {
      let aStr = a.value;
      let bStr = b.value;
      if (!caseSensitive) {
        aStr = aStr.toLowerCase();
        bStr = bStr.toLowerCase();
      }
      return aStr < bStr ? -1 : aStr > bStr ? 1 : 0;
    }
    default:
      throw new Error(`Cannot compare type: ${a.type}`);
  }
}
function getParameterDescriptor(argument) {
  if (argument.type === "Identifier") {
    return { name: argument.value };
  }
  const keywordArgument = argument;
  return { name: keywordArgument.key.value, defaultValue: keywordArgument.value };
}
function isSpecialMacroArgument(name) {
  return name === "kwargs" || name === "varargs";
}
function findAccessedSpecialMacroArguments(parameters, body) {
  const declared = /* @__PURE__ */ new Set();
  const accessed = /* @__PURE__ */ new Set();
  const declareName = (name) => {
    if (isSpecialMacroArgument(name)) {
      declared.add(name);
    }
  };
  const declareTarget = (target) => {
    if (target.type === "Identifier") {
      declareName(target.value);
    } else if (target.type === "TupleLiteral") {
      for (const item of target.value) {
        declareTarget(item);
      }
    }
  };
  const declareArgument = (argument) => {
    declareName(getParameterDescriptor(argument).name);
  };
  const visitArgumentDefaults = (args) => {
    for (const argument of args) {
      const parameter = getParameterDescriptor(argument);
      if (parameter.defaultValue) {
        visit(parameter.defaultValue);
      }
    }
  };
  const visitFilter = (filter) => {
    if (filter.type === "CallExpression") {
      visit(filter.args);
    }
  };
  const visit = (node) => {
    if (Array.isArray(node)) {
      for (const item of node) {
        visit(item);
      }
      return;
    }
    if (node instanceof Map) {
      for (const [key, value] of node) {
        visit(key);
        visit(value);
      }
      return;
    }
    if (!(node instanceof Statement)) {
      return;
    }
    switch (node.type) {
      case "For": {
        const statement = node;
        declareTarget(statement.loopvar);
        if (statement.iterable.type === "SelectExpression") {
          const iterable = statement.iterable;
          visit(iterable.lhs);
          visit(statement.body);
          visit(statement.defaultBlock);
          visit(iterable.test);
          return;
        }
        visit(statement.iterable);
        visit(statement.body);
        visit(statement.defaultBlock);
        return;
      }
      case "Set": {
        const statement = node;
        declareTarget(statement.assignee);
        visit(statement.value);
        visit(statement.body);
        return;
      }
      case "Macro": {
        const statement = node;
        for (const argument of statement.args) {
          declareArgument(argument);
        }
        visitArgumentDefaults(statement.args);
        visit(statement.body);
        return;
      }
      case "CallStatement": {
        const statement = node;
        visit(statement.call);
        for (const argument of statement.callerArgs ?? []) {
          declareArgument(argument);
        }
        visitArgumentDefaults(statement.callerArgs ?? []);
        visit(statement.body);
        return;
      }
      case "FilterStatement": {
        const statement = node;
        visit(statement.body);
        visitFilter(statement.filter);
        return;
      }
      case "Identifier": {
        const name = node.value;
        if (isSpecialMacroArgument(name) && !declared.has(name)) {
          accessed.add(name);
        }
        return;
      }
      case "MemberExpression": {
        const expression = node;
        visit(expression.object);
        if (expression.computed) {
          visit(expression.property);
        }
        return;
      }
      case "FilterExpression": {
        const expression = node;
        visit(expression.operand);
        visitFilter(expression.filter);
        return;
      }
      case "TestExpression":
        visit(node.operand);
        return;
      case "SelectExpression": {
        const expression = node;
        visit(expression.test);
        visit(expression.lhs);
        return;
      }
      case "KeywordArgumentExpression":
        visit(node.value);
        return;
      default:
        for (const child of Object.values(node)) {
          visit(child);
        }
    }
  };
  for (const parameter of parameters) {
    declareArgument(parameter);
  }
  visit(body);
  return accessed;
}
var Interpreter = class {
  global;
  constructor(env) {
    this.global = env ?? new Environment();
  }
  /**
   * Run the program.
   */
  run(program) {
    return this.evaluate(program, this.global);
  }
  /**
   * Evaluates expressions following the binary operation type.
   */
  evaluateBinaryExpression(node, environment) {
    const left = this.evaluate(node.left, environment);
    switch (node.operator.value) {
      case "and":
        return left.__bool__().value ? this.evaluate(node.right, environment) : left;
      case "or":
        return left.__bool__().value ? left : this.evaluate(node.right, environment);
    }
    const right = this.evaluate(node.right, environment);
    switch (node.operator.value) {
      case "==":
        return new BooleanValue(left.value == right.value);
      case "!=":
        return new BooleanValue(left.value != right.value);
    }
    if (left instanceof UndefinedValue || right instanceof UndefinedValue) {
      if (right instanceof UndefinedValue && ["in", "not in"].includes(node.operator.value)) {
        return new BooleanValue(node.operator.value === "not in");
      }
      throw new Error(`Cannot perform operation ${node.operator.value} on undefined values`);
    } else if (left instanceof NullValue || right instanceof NullValue) {
      throw new Error("Cannot perform operation on null values");
    } else if (node.operator.value === "~") {
      return new StringValue(left.value.toString() + right.value.toString());
    } else if (node.operator.value === "**" && isNumericLikeValue(left) && isNumericLikeValue(right)) {
      const a = getNumericValue(left);
      const b = getNumericValue(right);
      if (a === 0 && b < 0) {
        throw new Error("0.0 cannot be raised to a negative power");
      }
      const result = a ** b;
      if (!Number.isFinite(result)) {
        throw new Error("Exponentiation result is not a finite real number");
      }
      const isFloat = left instanceof FloatValue || right instanceof FloatValue || b < 0;
      return isFloat ? new FloatValue(result) : new IntegerValue(result);
    } else if ((left instanceof IntegerValue || left instanceof FloatValue) && (right instanceof IntegerValue || right instanceof FloatValue)) {
      const a = left.value, b = right.value;
      switch (node.operator.value) {
        case "+":
        case "-":
        case "*": {
          const res = node.operator.value === "+" ? a + b : node.operator.value === "-" ? a - b : a * b;
          const isFloat = left instanceof FloatValue || right instanceof FloatValue;
          return isFloat ? new FloatValue(res) : new IntegerValue(res);
        }
        case "/":
          return new FloatValue(a / b);
        case "//": {
          const res = Math.floor(a / b);
          const isFloat = left instanceof FloatValue || right instanceof FloatValue;
          return isFloat ? new FloatValue(res) : new IntegerValue(res);
        }
        case "%": {
          const rem = a % b;
          const isFloat = left instanceof FloatValue || right instanceof FloatValue;
          return isFloat ? new FloatValue(rem) : new IntegerValue(rem);
        }
        case "<":
          return new BooleanValue(a < b);
        case ">":
          return new BooleanValue(a > b);
        case ">=":
          return new BooleanValue(a >= b);
        case "<=":
          return new BooleanValue(a <= b);
      }
    } else if (left instanceof ArrayValue && right instanceof ArrayValue) {
      switch (node.operator.value) {
        case "+":
          return new ArrayValue(left.value.concat(right.value));
      }
    } else if (right instanceof ArrayValue) {
      const member = right.value.find((x) => x.value === left.value) !== void 0;
      switch (node.operator.value) {
        case "in":
          return new BooleanValue(member);
        case "not in":
          return new BooleanValue(!member);
      }
    }
    if (left instanceof StringValue || right instanceof StringValue) {
      switch (node.operator.value) {
        case "+":
          return new StringValue(left.value.toString() + right.value.toString());
      }
    }
    if (left instanceof StringValue && right instanceof StringValue) {
      switch (node.operator.value) {
        case "in":
          return new BooleanValue(right.value.includes(left.value));
        case "not in":
          return new BooleanValue(!right.value.includes(left.value));
      }
    }
    if (left instanceof StringValue && right instanceof ObjectValue) {
      switch (node.operator.value) {
        case "in":
          return new BooleanValue(right.value.has(left.value));
        case "not in":
          return new BooleanValue(!right.value.has(left.value));
      }
    }
    throw new SyntaxError(`Unknown operator "${node.operator.value}" between ${left.type} and ${right.type}`);
  }
  evaluateArguments(args, environment) {
    const positionalArguments = [];
    const keywordArguments = /* @__PURE__ */ new Map();
    const addKeywordArgument = (key, value) => {
      if (keywordArguments.has(key)) {
        throw new Error(`Got multiple values for keyword argument '${key}'`);
      }
      keywordArguments.set(key, value);
    };
    for (const argument of args) {
      if (argument.type === "SpreadExpression") {
        const spreadNode = argument;
        const val = this.evaluate(spreadNode.argument, environment);
        if (!(val instanceof ArrayValue)) {
          throw new Error(`Cannot unpack non-iterable type: ${val.type}`);
        }
        for (const item of val.value) {
          positionalArguments.push(item);
        }
      } else if (argument.type !== "KeywordArgumentExpression" && argument.type !== "KeywordSpreadExpression") {
        positionalArguments.push(this.evaluate(argument, environment));
      }
    }
    for (const argument of args) {
      if (argument.type === "KeywordArgumentExpression") {
        const kwarg = argument;
        addKeywordArgument(kwarg.key.value, this.evaluate(kwarg.value, environment));
      } else if (argument.type === "KeywordSpreadExpression") {
        const spreadNode = argument;
        const val = this.evaluate(spreadNode.argument, environment);
        if (!(val instanceof ObjectValue)) {
          throw new Error(`Argument after ** must be a mapping, not ${val.type}`);
        }
        for (const [key, value] of val.value) {
          addKeywordArgument(key, value);
        }
      }
    }
    return [positionalArguments, keywordArguments];
  }
  applyFilter(operand, filterNode, environment) {
    if (filterNode.type === "Identifier") {
      const filter = filterNode;
      if (filter.value === "safe") {
        return operand;
      }
      if (filter.value === "tojson") {
        return new StringValue(toJSON(operand, {}));
      }
      if (operand instanceof ArrayValue) {
        switch (filter.value) {
          case "list":
            return operand;
          case "first":
            return operand.value[0];
          case "last":
            return operand.value[operand.value.length - 1];
          case "length":
            return new IntegerValue(operand.value.length);
          case "reverse":
            return new ArrayValue(operand.value.slice().reverse());
          case "sort": {
            return new ArrayValue(operand.value.slice().sort((a, b) => compareRuntimeValues(a, b, false)));
          }
          case "join":
            return new StringValue(operand.value.map((x) => x.value).join(""));
          case "string":
            return new StringValue(toJSON(operand, {}, 0, false));
          case "unique": {
            const seen = /* @__PURE__ */ new Set();
            const output = [];
            for (const item of operand.value) {
              if (!seen.has(item.value)) {
                seen.add(item.value);
                output.push(item);
              }
            }
            return new ArrayValue(output);
          }
          default:
            throw new Error(`Unknown ArrayValue filter: ${filter.value}`);
        }
      } else if (operand instanceof StringValue) {
        switch (filter.value) {
          case "length":
          case "upper":
          case "lower":
          case "title":
          case "capitalize": {
            const builtin = operand.builtins.get(filter.value);
            if (builtin instanceof FunctionValue) {
              return builtin.value(
                /* no arguments */
                [],
                environment
              );
            } else if (builtin instanceof IntegerValue) {
              return builtin;
            } else {
              throw new Error(`Unknown StringValue filter: ${filter.value}`);
            }
          }
          case "trim":
            return new StringValue(operand.value.trim());
          case "indent":
            return new StringValue(
              operand.value.split("\n").map(
                (x, i) => (
                  // By default, don't indent the first line or empty lines
                  i === 0 || x.length === 0 ? x : "    " + x
                )
              ).join("\n")
            );
          case "join":
          case "string":
            return operand;
          case "int": {
            const val = parseInt(operand.value, 10);
            return new IntegerValue(isNaN(val) ? 0 : val);
          }
          case "float": {
            const val = parseFloat(operand.value);
            return new FloatValue(isNaN(val) ? 0 : val);
          }
          default:
            throw new Error(`Unknown StringValue filter: ${filter.value}`);
        }
      } else if (operand instanceof IntegerValue || operand instanceof FloatValue) {
        switch (filter.value) {
          case "abs":
            return operand instanceof IntegerValue ? new IntegerValue(Math.abs(operand.value)) : new FloatValue(Math.abs(operand.value));
          case "int":
            return new IntegerValue(Math.floor(operand.value));
          case "float":
            return new FloatValue(operand.value);
          case "string":
            return new StringValue(operand.toString());
          default:
            throw new Error(`Unknown NumericValue filter: ${filter.value}`);
        }
      } else if (operand instanceof ObjectValue) {
        switch (filter.value) {
          case "items":
            return new ArrayValue(
              Array.from(operand.value.entries()).map(([key, value]) => new ArrayValue([new StringValue(key), value]))
            );
          case "length":
            return new IntegerValue(operand.value.size);
          default: {
            const builtin = operand.builtins.get(filter.value);
            if (builtin) {
              if (builtin instanceof FunctionValue) {
                return builtin.value([], environment);
              }
              return builtin;
            }
            throw new Error(`Unknown ObjectValue filter: ${filter.value}`);
          }
        }
      } else if (operand instanceof BooleanValue) {
        switch (filter.value) {
          case "bool":
            return new BooleanValue(operand.value);
          case "int":
            return new IntegerValue(operand.value ? 1 : 0);
          case "float":
            return new FloatValue(operand.value ? 1 : 0);
          case "string":
            return new StringValue(operand.value ? "true" : "false");
          default:
            throw new Error(`Unknown BooleanValue filter: ${filter.value}`);
        }
      }
      throw new Error(`Cannot apply filter "${filter.value}" to type: ${operand.type}`);
    } else if (filterNode.type === "CallExpression") {
      const filter = filterNode;
      if (filter.callee.type !== "Identifier") {
        throw new Error(`Unknown filter: ${filter.callee.type}`);
      }
      const filterName = filter.callee.value;
      if (filterName === "tojson") {
        const [, kwargs] = this.evaluateArguments(filter.args, environment);
        const indent = kwargs.get("indent") ?? new NullValue();
        if (!(indent instanceof IntegerValue || indent instanceof NullValue)) {
          throw new Error("If set, indent must be a number");
        }
        const ensureAscii = kwargs.get("ensure_ascii") ?? new BooleanValue(false);
        if (!(ensureAscii instanceof BooleanValue)) {
          throw new Error("If set, ensure_ascii must be a boolean");
        }
        const sortKeys = kwargs.get("sort_keys") ?? new BooleanValue(false);
        if (!(sortKeys instanceof BooleanValue)) {
          throw new Error("If set, sort_keys must be a boolean");
        }
        const separatorsArg = kwargs.get("separators") ?? new NullValue();
        let separators = null;
        if (separatorsArg instanceof ArrayValue || separatorsArg instanceof TupleValue) {
          if (separatorsArg.value.length !== 2) {
            throw new Error("separators must be a tuple of two strings");
          }
          const [itemSep, keySep] = separatorsArg.value;
          if (!(itemSep instanceof StringValue) || !(keySep instanceof StringValue)) {
            throw new Error("separators must be a tuple of two strings");
          }
          separators = [itemSep.value, keySep.value];
        } else if (!(separatorsArg instanceof NullValue)) {
          throw new Error("If set, separators must be a tuple of two strings");
        }
        return new StringValue(
          toJSON(operand, {
            indent: indent.value,
            ensureAscii: ensureAscii.value,
            sortKeys: sortKeys.value,
            separators
          })
        );
      } else if (filterName === "join") {
        let value;
        if (operand instanceof StringValue) {
          value = Array.from(operand.value);
        } else if (operand instanceof ArrayValue) {
          value = operand.value.map((x) => x.value);
        } else {
          throw new Error(`Cannot apply filter "${filterName}" to type: ${operand.type}`);
        }
        const [args, kwargs] = this.evaluateArguments(filter.args, environment);
        const separator = args.at(0) ?? kwargs.get("separator") ?? new StringValue("");
        if (!(separator instanceof StringValue)) {
          throw new Error("separator must be a string");
        }
        return new StringValue(value.join(separator.value));
      } else if (filterName === "int" || filterName === "float") {
        const [args, kwargs] = this.evaluateArguments(filter.args, environment);
        const defaultValue = args.at(0) ?? kwargs.get("default") ?? (filterName === "int" ? new IntegerValue(0) : new FloatValue(0));
        if (operand instanceof StringValue) {
          const val = filterName === "int" ? parseInt(operand.value, 10) : parseFloat(operand.value);
          return isNaN(val) ? defaultValue : filterName === "int" ? new IntegerValue(val) : new FloatValue(val);
        } else if (operand instanceof IntegerValue || operand instanceof FloatValue) {
          return operand;
        } else if (operand instanceof BooleanValue) {
          return filterName === "int" ? new IntegerValue(operand.value ? 1 : 0) : new FloatValue(operand.value ? 1 : 0);
        } else {
          throw new Error(`Cannot apply filter "${filterName}" to type: ${operand.type}`);
        }
      } else if (filterName === "default") {
        const [args, kwargs] = this.evaluateArguments(filter.args, environment);
        const defaultValue = args[0] ?? new StringValue("");
        const booleanValue = args[1] ?? kwargs.get("boolean") ?? new BooleanValue(false);
        if (!(booleanValue instanceof BooleanValue)) {
          throw new Error("`default` filter flag must be a boolean");
        }
        if (operand instanceof UndefinedValue || booleanValue.value && !operand.__bool__().value) {
          return defaultValue;
        }
        return operand;
      }
      if (operand instanceof ArrayValue) {
        switch (filterName) {
          case "sort": {
            const [args, kwargs] = this.evaluateArguments(filter.args, environment);
            const reverse = args.at(0) ?? kwargs.get("reverse") ?? new BooleanValue(false);
            if (!(reverse instanceof BooleanValue)) {
              throw new Error("reverse must be a boolean");
            }
            const caseSensitive = args.at(1) ?? kwargs.get("case_sensitive") ?? new BooleanValue(false);
            if (!(caseSensitive instanceof BooleanValue)) {
              throw new Error("case_sensitive must be a boolean");
            }
            const attribute = args.at(2) ?? kwargs.get("attribute") ?? new NullValue();
            if (!(attribute instanceof StringValue || attribute instanceof IntegerValue || attribute instanceof NullValue)) {
              throw new Error("attribute must be a string, integer, or null");
            }
            const getSortValue = (item) => {
              if (attribute instanceof NullValue) {
                return item;
              }
              const attrPath = attribute instanceof IntegerValue ? String(attribute.value) : attribute.value;
              return getAttributeValue(item, attrPath);
            };
            return new ArrayValue(
              operand.value.slice().sort((a, b) => {
                const aVal = getSortValue(a);
                const bVal = getSortValue(b);
                const result = compareRuntimeValues(aVal, bVal, caseSensitive.value);
                return reverse.value ? -result : result;
              })
            );
          }
          case "selectattr":
          case "rejectattr": {
            const select = filterName === "selectattr";
            if (operand.value.some((item) => !isAttributeContainer(item))) {
              throw new Error(`\`${filterName}\` can only be applied to array of objects`);
            }
            if (filter.args.some((x) => x.type !== "StringLiteral")) {
              throw new Error(`arguments of \`${filterName}\` must be strings`);
            }
            const [attr, testName, value] = filter.args.map((x) => this.evaluate(x, environment));
            let testFunction;
            if (testName) {
              const test = environment.tests.get(testName.value);
              if (!test) {
                throw new Error(`Unknown test: ${testName.value}`);
              }
              testFunction = test;
            } else {
              testFunction = (...x) => x[0].__bool__().value;
            }
            const filtered = operand.value.filter((item) => {
              const a = item.value.get(attr.value);
              const result = a ? testFunction(a, value) : false;
              return select ? result : !result;
            });
            return new ArrayValue(filtered);
          }
          case "map": {
            const [, kwargs] = this.evaluateArguments(filter.args, environment);
            if (kwargs.has("attribute")) {
              const attr = kwargs.get("attribute");
              if (!(attr instanceof StringValue)) {
                throw new Error("attribute must be a string");
              }
              const defaultValue = kwargs.get("default");
              const mapped = operand.value.map((item) => {
                if (!isAttributeContainer(item)) {
                  throw new Error("items in map must be an object");
                }
                const value = getAttributeValue(item, attr.value);
                return value instanceof UndefinedValue ? defaultValue ?? new UndefinedValue() : value;
              });
              return new ArrayValue(mapped);
            } else {
              throw new Error("`map` expressions without `attribute` set are not currently supported.");
            }
          }
        }
        throw new Error(`Unknown ArrayValue filter: ${filterName}`);
      } else if (operand instanceof StringValue) {
        switch (filterName) {
          case "indent": {
            const [args, kwargs] = this.evaluateArguments(filter.args, environment);
            const width = args.at(0) ?? kwargs.get("width") ?? new IntegerValue(4);
            if (!(width instanceof IntegerValue)) {
              throw new Error("width must be a number");
            }
            const first = args.at(1) ?? kwargs.get("first") ?? new BooleanValue(false);
            const blank = args.at(2) ?? kwargs.get("blank") ?? new BooleanValue(false);
            const lines = operand.value.split("\n");
            const indent = " ".repeat(width.value);
            const indented = lines.map(
              (x, i) => !first.value && i === 0 || !blank.value && x.length === 0 ? x : indent + x
            );
            return new StringValue(indented.join("\n"));
          }
          case "replace": {
            const replaceFn = operand.builtins.get("replace");
            if (!(replaceFn instanceof FunctionValue)) {
              throw new Error("replace filter not available");
            }
            const [args, kwargs] = this.evaluateArguments(filter.args, environment);
            return replaceFn.value([...args, new KeywordArgumentsValue(kwargs)], environment);
          }
        }
        throw new Error(`Unknown StringValue filter: ${filterName}`);
      } else if (operand instanceof ObjectValue) {
        const builtin = operand.builtins.get(filterName);
        if (builtin && builtin instanceof FunctionValue) {
          const [args, kwargs] = this.evaluateArguments(filter.args, environment);
          if (kwargs.size > 0) {
            args.push(new KeywordArgumentsValue(kwargs));
          }
          return builtin.value(args, environment);
        }
        throw new Error(`Unknown ObjectValue filter: ${filterName}`);
      } else {
        throw new Error(`Cannot apply filter "${filterName}" to type: ${operand.type}`);
      }
    }
    throw new Error(`Unknown filter: ${filterNode.type}`);
  }
  /**
   * Evaluates expressions following the filter operation type.
   */
  evaluateFilterExpression(node, environment) {
    const operand = this.evaluate(node.operand, environment);
    return this.applyFilter(operand, node.filter, environment);
  }
  /**
   * Evaluates expressions following the test operation type.
   */
  evaluateTestExpression(node, environment) {
    const operand = this.evaluate(node.operand, environment);
    const test = environment.tests.get(node.test.value);
    if (!test) {
      throw new Error(`Unknown test: ${node.test.value}`);
    }
    const result = test(operand);
    return new BooleanValue(node.negate ? !result : result);
  }
  /**
   * Evaluates expressions following the select operation type.
   */
  evaluateSelectExpression(node, environment) {
    const predicate = this.evaluate(node.test, environment);
    if (!predicate.__bool__().value) {
      return new UndefinedValue();
    }
    return this.evaluate(node.lhs, environment);
  }
  /**
   * Evaluates expressions following the unary operation type.
   */
  evaluateUnaryExpression(node, environment) {
    const argument = this.evaluate(node.argument, environment);
    switch (node.operator.value) {
      case "not":
        return new BooleanValue(!argument.value);
      case "+":
      case "-": {
        const sign = node.operator.value === "-" ? -1 : 1;
        if (argument instanceof IntegerValue || argument instanceof FloatValue || argument instanceof BooleanValue) {
          const value = argument instanceof BooleanValue ? argument.value ? 1 : 0 : argument.value;
          const result = sign * value;
          return argument instanceof FloatValue ? new FloatValue(result) : new IntegerValue(result);
        }
        throw new SyntaxError(`Unknown operator "${node.operator.value}" for ${argument.type}`);
      }
      default:
        throw new SyntaxError(`Unknown operator: ${node.operator.value}`);
    }
  }
  evaluateTernaryExpression(node, environment) {
    const cond = this.evaluate(node.condition, environment);
    return cond.__bool__().value ? this.evaluate(node.trueExpr, environment) : this.evaluate(node.falseExpr, environment);
  }
  evalProgram(program, environment) {
    return this.evaluateBlock(program.body, environment);
  }
  evaluateBlock(statements, environment) {
    let result = "";
    for (const statement of statements) {
      const lastEvaluated = this.evaluate(statement, environment);
      if (lastEvaluated.type !== "NullValue" && lastEvaluated.type !== "UndefinedValue") {
        result += lastEvaluated.toString();
      }
    }
    return new StringValue(result);
  }
  evaluateIdentifier(node, environment) {
    return environment.lookupVariable(node.value);
  }
  evaluateCallExpression(expr, environment) {
    const [args, kwargs] = this.evaluateArguments(expr.args, environment);
    if (kwargs.size > 0) {
      args.push(new KeywordArgumentsValue(kwargs));
    }
    const fn = this.evaluate(expr.callee, environment);
    if (fn.type !== "FunctionValue") {
      throw new Error(`Cannot call something that is not a function: got ${fn.type}`);
    }
    return fn.value(args, environment);
  }
  evaluateSliceExpression(object, expr, environment) {
    if (!(object instanceof ArrayValue || object instanceof StringValue)) {
      throw new Error("Slice object must be an array or string");
    }
    const start = this.evaluate(expr.start, environment);
    const stop = this.evaluate(expr.stop, environment);
    const step = this.evaluate(expr.step, environment);
    if (!(start instanceof IntegerValue || start instanceof UndefinedValue)) {
      throw new Error("Slice start must be numeric or undefined");
    }
    if (!(stop instanceof IntegerValue || stop instanceof UndefinedValue)) {
      throw new Error("Slice stop must be numeric or undefined");
    }
    if (!(step instanceof IntegerValue || step instanceof UndefinedValue)) {
      throw new Error("Slice step must be numeric or undefined");
    }
    if (object instanceof ArrayValue) {
      return new ArrayValue(slice(object.value, start.value, stop.value, step.value));
    } else {
      return new StringValue(slice(Array.from(object.value), start.value, stop.value, step.value).join(""));
    }
  }
  evaluateMemberExpression(expr, environment) {
    const object = this.evaluate(expr.object, environment);
    let property;
    if (expr.computed) {
      if (expr.property.type === "SliceExpression") {
        return this.evaluateSliceExpression(object, expr.property, environment);
      } else {
        property = this.evaluate(expr.property, environment);
      }
    } else if (expr.property.type === "IntegerLiteral") {
      property = new IntegerValue(expr.property.value);
    } else {
      property = new StringValue(expr.property.value);
    }
    let value;
    if (isAttributeContainer(object)) {
      if (!(property instanceof StringValue)) {
        throw new Error(`Cannot access property with non-string: got ${property.type}`);
      }
      value = object.value.get(property.value) ?? (object instanceof ObjectValue ? object.builtins.get(property.value) : void 0);
    } else if (object instanceof ArrayValue || object instanceof StringValue) {
      if (property instanceof IntegerValue) {
        value = object.value.at(property.value);
        if (object instanceof StringValue) {
          value = new StringValue(object.value.at(property.value));
        }
      } else if (property instanceof StringValue) {
        value = object.builtins.get(property.value);
      } else {
        throw new Error(`Cannot access property with non-string/non-number: got ${property.type}`);
      }
    } else {
      if (!(property instanceof StringValue)) {
        throw new Error(`Cannot access property with non-string: got ${property.type}`);
      }
      value = object.builtins.get(property.value);
    }
    return value instanceof RuntimeValue ? value : new UndefinedValue();
  }
  evaluateSet(node, environment) {
    const rhs = node.value ? this.evaluate(node.value, environment) : this.evaluateBlock(node.body, environment);
    if (node.assignee.type === "Identifier") {
      const variableName = node.assignee.value;
      environment.setVariable(variableName, rhs);
    } else if (node.assignee.type === "TupleLiteral") {
      const tuple = node.assignee;
      if (!(rhs instanceof ArrayValue)) {
        throw new Error(`Cannot unpack non-iterable type in set: ${rhs.type}`);
      }
      const arr = rhs.value;
      if (arr.length !== tuple.value.length) {
        throw new Error(`Too ${tuple.value.length > arr.length ? "few" : "many"} items to unpack in set`);
      }
      for (let i = 0; i < tuple.value.length; ++i) {
        const elem = tuple.value[i];
        if (elem.type !== "Identifier") {
          throw new Error(`Cannot unpack to non-identifier in set: ${elem.type}`);
        }
        environment.setVariable(elem.value, arr[i]);
      }
    } else if (node.assignee.type === "MemberExpression") {
      const member = node.assignee;
      const object = this.evaluate(member.object, environment);
      if (!(object instanceof NamespaceValue)) {
        throw new Error("cannot assign attribute on non-namespace object");
      }
      if (member.property.type !== "Identifier") {
        throw new Error("Cannot assign to member with non-identifier property");
      }
      object.value.set(member.property.value, rhs);
    } else {
      throw new Error(`Invalid LHS inside assignment expression: ${JSON.stringify(node.assignee)}`);
    }
    return new NullValue();
  }
  evaluateIf(node, environment) {
    const test = this.evaluate(node.test, environment);
    return this.evaluateBlock(test.__bool__().value ? node.body : node.alternate, environment);
  }
  evaluateFor(node, environment) {
    const scope = new Environment(environment);
    let test, iterable;
    if (node.iterable.type === "SelectExpression") {
      const select = node.iterable;
      iterable = this.evaluate(select.lhs, scope);
      test = select.test;
    } else {
      iterable = this.evaluate(node.iterable, scope);
    }
    if (!(iterable instanceof ArrayValue || iterable instanceof ObjectValue)) {
      throw new Error(`Expected iterable or object type in for loop: got ${iterable.type}`);
    }
    if (iterable instanceof ObjectValue) {
      iterable = iterable.keys();
    }
    const items = [];
    const scopeUpdateFunctions = [];
    for (let i = 0; i < iterable.value.length; ++i) {
      const loopScope = new Environment(scope);
      const current = iterable.value[i];
      let scopeUpdateFunction;
      if (node.loopvar.type === "Identifier") {
        scopeUpdateFunction = (scope2) => scope2.setVariable(node.loopvar.value, current);
      } else if (node.loopvar.type === "TupleLiteral") {
        const loopvar = node.loopvar;
        if (current.type !== "ArrayValue") {
          throw new Error(`Cannot unpack non-iterable type: ${current.type}`);
        }
        const c = current;
        if (loopvar.value.length !== c.value.length) {
          throw new Error(`Too ${loopvar.value.length > c.value.length ? "few" : "many"} items to unpack`);
        }
        scopeUpdateFunction = (scope2) => {
          for (let j = 0; j < loopvar.value.length; ++j) {
            if (loopvar.value[j].type !== "Identifier") {
              throw new Error(`Cannot unpack non-identifier type: ${loopvar.value[j].type}`);
            }
            scope2.setVariable(loopvar.value[j].value, c.value[j]);
          }
        };
      } else {
        throw new Error(`Invalid loop variable(s): ${node.loopvar.type}`);
      }
      if (test) {
        scopeUpdateFunction(loopScope);
        const testValue = this.evaluate(test, loopScope);
        if (!testValue.__bool__().value) {
          continue;
        }
      }
      items.push(current);
      scopeUpdateFunctions.push(scopeUpdateFunction);
    }
    let result = "";
    let noIteration = true;
    for (let i = 0; i < items.length; ++i) {
      const loop = /* @__PURE__ */ new Map([
        ["index", new IntegerValue(i + 1)],
        ["index0", new IntegerValue(i)],
        ["revindex", new IntegerValue(items.length - i)],
        ["revindex0", new IntegerValue(items.length - i - 1)],
        ["first", new BooleanValue(i === 0)],
        ["last", new BooleanValue(i === items.length - 1)],
        ["length", new IntegerValue(items.length)],
        ["previtem", i > 0 ? items[i - 1] : new UndefinedValue()],
        ["nextitem", i < items.length - 1 ? items[i + 1] : new UndefinedValue()]
      ]);
      scope.setVariable("loop", new ObjectValue(loop));
      scopeUpdateFunctions[i](scope);
      try {
        const evaluated = this.evaluateBlock(node.body, scope);
        result += evaluated.value;
      } catch (err) {
        if (err instanceof ContinueControl) {
          continue;
        }
        if (err instanceof BreakControl) {
          break;
        }
        throw err;
      }
      noIteration = false;
    }
    if (noIteration) {
      const defaultEvaluated = this.evaluateBlock(node.defaultBlock, scope);
      result += defaultEvaluated.value;
    }
    return new StringValue(result);
  }
  /**
   * Bind every parameter name and special argument before evaluating defaults,
   * preventing unbound parameters from resolving in an outer scope.
   */
  bindMacroArguments(displayName, parameters, specialArguments, args, scope) {
    const positionalArguments = args.slice();
    let keywordArguments = /* @__PURE__ */ new Map();
    if (positionalArguments.at(-1) instanceof KeywordArgumentsValue) {
      keywordArguments = new Map(positionalArguments.pop().value);
    }
    const pendingDefaults = [];
    for (let i = 0; i < parameters.length; ++i) {
      const { name, defaultValue } = getParameterDescriptor(parameters[i]);
      let value = positionalArguments[i];
      if (value === void 0 && keywordArguments.has(name)) {
        value = keywordArguments.get(name);
        keywordArguments.delete(name);
      }
      if (value === void 0 && defaultValue !== void 0) {
        pendingDefaults.push([name, defaultValue]);
      }
      scope.setVariable(name, value ?? new UndefinedValue());
    }
    if (specialArguments.has("kwargs")) {
      scope.setVariable("kwargs", new ObjectValue(keywordArguments));
    } else if (keywordArguments.size > 0) {
      throw new Error(`macro ${displayName} takes no keyword argument '${keywordArguments.keys().next().value}'`);
    }
    if (specialArguments.has("varargs")) {
      scope.setVariable("varargs", new ArrayValue(positionalArguments.slice(parameters.length)));
    } else if (positionalArguments.length > parameters.length) {
      throw new Error(`macro ${displayName} takes not more than ${parameters.length} argument(s)`);
    }
    for (const [name, defaultValue] of pendingDefaults) {
      scope.setVariable(name, this.evaluate(defaultValue, scope));
    }
  }
  /**
   * See https://jinja.palletsprojects.com/en/3.1.x/templates/#macros for more information.
   */
  evaluateMacro(node, environment) {
    const specialArguments = findAccessedSpecialMacroArguments(node.args, node.body);
    environment.setVariable(
      node.name.value,
      new FunctionValue((args, scope) => {
        const macroScope = new Environment(scope);
        this.bindMacroArguments(`'${node.name.value}'`, node.args, specialArguments, args, macroScope);
        return this.evaluateBlock(node.body, macroScope);
      })
    );
    return new NullValue();
  }
  evaluateCallStatement(node, environment) {
    const parameters = node.callerArgs ?? [];
    const specialArguments = findAccessedSpecialMacroArguments(parameters, node.body);
    const callerFn = new FunctionValue((callerArguments) => {
      const callBlockEnv = new Environment(environment);
      this.bindMacroArguments("None", parameters, specialArguments, callerArguments, callBlockEnv);
      return this.evaluateBlock(node.body, callBlockEnv);
    });
    const [macroArgs, macroKwargs] = this.evaluateArguments(node.call.args, environment);
    macroArgs.push(new KeywordArgumentsValue(macroKwargs));
    const fn = this.evaluate(node.call.callee, environment);
    if (fn.type !== "FunctionValue") {
      throw new Error(`Cannot call something that is not a function: got ${fn.type}`);
    }
    const newEnv = new Environment(environment);
    newEnv.setVariable("caller", callerFn);
    return fn.value(macroArgs, newEnv);
  }
  evaluateFilterStatement(node, environment) {
    const rendered = this.evaluateBlock(node.body, environment);
    return this.applyFilter(rendered, node.filter, environment);
  }
  evaluate(statement, environment) {
    if (!statement) {
      return new UndefinedValue();
    }
    switch (statement.type) {
      case "Program":
        return this.evalProgram(statement, environment);
      case "Set":
        return this.evaluateSet(statement, environment);
      case "If":
        return this.evaluateIf(statement, environment);
      case "For":
        return this.evaluateFor(statement, environment);
      case "Macro":
        return this.evaluateMacro(statement, environment);
      case "CallStatement":
        return this.evaluateCallStatement(statement, environment);
      case "Break":
        throw new BreakControl();
      case "Continue":
        throw new ContinueControl();
      case "IntegerLiteral":
        return new IntegerValue(statement.value);
      case "FloatLiteral":
        return new FloatValue(statement.value);
      case "StringLiteral":
        return new StringValue(statement.value);
      case "ArrayLiteral":
        return new ArrayValue(statement.value.map((x) => this.evaluate(x, environment)));
      case "TupleLiteral":
        return new TupleValue(statement.value.map((x) => this.evaluate(x, environment)));
      case "ObjectLiteral": {
        const mapping = /* @__PURE__ */ new Map();
        for (const [key, value] of statement.value) {
          const evaluatedKey = this.evaluate(key, environment);
          if (!(evaluatedKey instanceof StringValue)) {
            throw new Error(`Object keys must be strings: got ${evaluatedKey.type}`);
          }
          mapping.set(evaluatedKey.value, this.evaluate(value, environment));
        }
        return new ObjectValue(mapping);
      }
      case "Identifier":
        return this.evaluateIdentifier(statement, environment);
      case "CallExpression":
        return this.evaluateCallExpression(statement, environment);
      case "MemberExpression":
        return this.evaluateMemberExpression(statement, environment);
      case "UnaryExpression":
        return this.evaluateUnaryExpression(statement, environment);
      case "BinaryExpression":
        return this.evaluateBinaryExpression(statement, environment);
      case "FilterExpression":
        return this.evaluateFilterExpression(statement, environment);
      case "FilterStatement":
        return this.evaluateFilterStatement(statement, environment);
      case "TestExpression":
        return this.evaluateTestExpression(statement, environment);
      case "SelectExpression":
        return this.evaluateSelectExpression(statement, environment);
      case "Ternary":
        return this.evaluateTernaryExpression(statement, environment);
      case "Comment":
        return new NullValue();
      default:
        throw new SyntaxError(`Unknown node type: ${statement.type}`);
    }
  }
};
function convertToRuntimeValues(input) {
  switch (typeof input) {
    case "number":
      return Number.isInteger(input) ? new IntegerValue(input) : new FloatValue(input);
    case "string":
      return new StringValue(input);
    case "boolean":
      return new BooleanValue(input);
    case "undefined":
      return new UndefinedValue();
    case "object":
      if (input === null) {
        return new NullValue();
      } else if (Array.isArray(input)) {
        return new ArrayValue(input.map(convertToRuntimeValues));
      } else {
        return new ObjectValue(
          new Map(Object.entries(input).map(([key, value]) => [key, convertToRuntimeValues(value)]))
        );
      }
    case "function":
      return new FunctionValue((args, _scope) => {
        const result = input(...args.map((x) => x.value)) ?? null;
        return convertToRuntimeValues(result);
      });
    default:
      throw new Error(`Cannot convert to runtime value: ${input}`);
  }
}

// src/format.ts
var NEWLINE = "\n";
var OPEN_STATEMENT = "{%- ";
var CLOSE_STATEMENT = " -%}";
var PRECEDENCE = Object.freeze({
  CONDITIONAL: 0,
  // a if b else c
  LOGICAL_OR: 1,
  // or
  LOGICAL_AND: 2,
  // and
  LOGICAL_NOT: 3,
  // not a
  COMPARISON: 4,
  // == != < <= > >= in, not in
  ADDITIVE: 5,
  // + -
  MULTIPLICATIVE: 6,
  // * / // %
  EXPONENTIATION: 7,
  // **
  TEST: 8,
  // is
  FILTER: 9,
  // |
  UNARY_SIGN: 10,
  // -a +a
  ATOM: 11
  // literals, identifiers, calls, member accesses
});
function getBinaryOperatorPrecedence(expr) {
  switch (expr.operator.type) {
    case "ExponentiationBinaryOperator":
      return PRECEDENCE.EXPONENTIATION;
    case "MultiplicativeBinaryOperator":
      return PRECEDENCE.MULTIPLICATIVE;
    case "AdditiveBinaryOperator":
      return PRECEDENCE.ADDITIVE;
    case "ComparisonBinaryOperator":
      return PRECEDENCE.COMPARISON;
    case "Identifier":
      if (expr.operator.value === "and") {
        return PRECEDENCE.LOGICAL_AND;
      }
      if (expr.operator.value === "in" || expr.operator.value === "not in") {
        return PRECEDENCE.COMPARISON;
      }
      return PRECEDENCE.LOGICAL_OR;
  }
  return PRECEDENCE.LOGICAL_OR;
}
function getPrecedence(node) {
  switch (node.type) {
    case "SelectExpression":
    case "Ternary":
      return PRECEDENCE.CONDITIONAL;
    case "BinaryExpression":
      return getBinaryOperatorPrecedence(node);
    case "UnaryExpression":
      return node.operator.value === "not" ? PRECEDENCE.LOGICAL_NOT : PRECEDENCE.UNARY_SIGN;
    case "TestExpression":
      return PRECEDENCE.TEST;
    case "FilterExpression":
      return PRECEDENCE.FILTER;
    default:
      return PRECEDENCE.ATOM;
  }
}
function formatOperand(node, minPrecedence) {
  const expr = formatExpression(node);
  return getPrecedence(node) < minPrecedence ? `(${expr})` : expr;
}
function format(program, indent = "	") {
  const indentStr = typeof indent === "number" ? " ".repeat(indent) : indent;
  const body = formatStatements(program.body, 0, indentStr);
  return body.replace(/\n$/, "");
}
function createStatement(...text) {
  return OPEN_STATEMENT + text.join(" ") + CLOSE_STATEMENT;
}
function formatStatements(stmts, depth, indentStr) {
  return stmts.map((stmt) => formatStatement(stmt, depth, indentStr)).join(NEWLINE);
}
function formatExpressionList(expressions) {
  return expressions.map((expression) => formatExpression(expression)).join(", ");
}
function formatStatement(node, depth, indentStr) {
  const pad = indentStr.repeat(depth);
  switch (node.type) {
    case "Program":
      return formatStatements(node.body, depth, indentStr);
    case "If":
      return formatIf(node, depth, indentStr);
    case "For":
      return formatFor(node, depth, indentStr);
    case "Set":
      return formatSet(node, depth, indentStr);
    case "Macro":
      return formatMacro(node, depth, indentStr);
    case "Break":
      return pad + createStatement("break");
    case "Continue":
      return pad + createStatement("continue");
    case "CallStatement":
      return formatCallStatement(node, depth, indentStr);
    case "FilterStatement":
      return formatFilterStatement(node, depth, indentStr);
    case "Comment":
      return pad + "{# " + node.value + " #}";
    default:
      return pad + "{{- " + formatExpression(node) + " -}}";
  }
}
function formatIf(node, depth, indentStr) {
  const pad = indentStr.repeat(depth);
  const clauses = [];
  let current = node;
  while (current) {
    clauses.push({ test: current.test, body: current.body });
    if (current.alternate.length === 1 && current.alternate[0].type === "If") {
      current = current.alternate[0];
    } else {
      break;
    }
  }
  let out = pad + createStatement("if", formatExpression(clauses[0].test)) + NEWLINE + formatStatements(clauses[0].body, depth + 1, indentStr);
  for (let i = 1; i < clauses.length; ++i) {
    out += NEWLINE + pad + createStatement("elif", formatExpression(clauses[i].test)) + NEWLINE + formatStatements(clauses[i].body, depth + 1, indentStr);
  }
  if (current && current.alternate.length > 0) {
    out += NEWLINE + pad + createStatement("else") + NEWLINE + formatStatements(current.alternate, depth + 1, indentStr);
  }
  out += NEWLINE + pad + createStatement("endif");
  return out;
}
function formatFor(node, depth, indentStr) {
  const pad = indentStr.repeat(depth);
  let formattedIterable = "";
  if (node.iterable.type === "SelectExpression") {
    const n = node.iterable;
    formattedIterable = `${formatExpression(n.lhs)} if ${formatExpression(n.test)}`;
  } else {
    formattedIterable = formatExpression(node.iterable);
  }
  let out = pad + createStatement("for", formatExpression(node.loopvar), "in", formattedIterable) + NEWLINE + formatStatements(node.body, depth + 1, indentStr);
  if (node.defaultBlock.length > 0) {
    out += NEWLINE + pad + createStatement("else") + NEWLINE + formatStatements(node.defaultBlock, depth + 1, indentStr);
  }
  out += NEWLINE + pad + createStatement("endfor");
  return out;
}
function formatSet(node, depth, indentStr) {
  const pad = indentStr.repeat(depth);
  const left = formatExpression(node.assignee);
  const right = node.value ? formatExpression(node.value) : "";
  const value = pad + createStatement("set", `${left}${node.value ? " = " + right : ""}`);
  if (node.body.length === 0) {
    return value;
  }
  return value + NEWLINE + formatStatements(node.body, depth + 1, indentStr) + NEWLINE + pad + createStatement("endset");
}
function formatMacro(node, depth, indentStr) {
  const pad = indentStr.repeat(depth);
  const args = formatExpressionList(node.args);
  return pad + createStatement("macro", `${node.name.value}(${args})`) + NEWLINE + formatStatements(node.body, depth + 1, indentStr) + NEWLINE + pad + createStatement("endmacro");
}
function formatCallStatement(node, depth, indentStr) {
  const pad = indentStr.repeat(depth);
  const params = node.callerArgs && node.callerArgs.length > 0 ? `(${formatExpressionList(node.callerArgs)})` : "";
  const callExpr = formatExpression(node.call);
  let out = pad + createStatement(`call${params}`, callExpr) + NEWLINE;
  out += formatStatements(node.body, depth + 1, indentStr) + NEWLINE;
  out += pad + createStatement("endcall");
  return out;
}
function formatFilterStatement(node, depth, indentStr) {
  const pad = indentStr.repeat(depth);
  const spec = node.filter.type === "Identifier" ? node.filter.value : formatExpression(node.filter);
  let out = pad + createStatement("filter", spec) + NEWLINE;
  out += formatStatements(node.body, depth + 1, indentStr) + NEWLINE;
  out += pad + createStatement("endfilter");
  return out;
}
function formatExpression(node) {
  switch (node.type) {
    case "SpreadExpression": {
      const n = node;
      return `*${formatExpression(n.argument)}`;
    }
    case "KeywordSpreadExpression": {
      const n = node;
      return `**${formatExpression(n.argument)}`;
    }
    case "Identifier":
      return node.value;
    case "IntegerLiteral":
      return `${node.value}`;
    case "FloatLiteral": {
      const value = node.value;
      if (Object.is(value, -0)) {
        return "-0.0";
      }
      return value % 1 === 0 ? value.toFixed(1) : value.toString();
    }
    case "StringLiteral":
      return JSON.stringify(node.value);
    case "BinaryExpression": {
      const n = node;
      const thisPrecedence = getBinaryOperatorPrecedence(n);
      const left = formatOperand(n.left, thisPrecedence);
      const right = formatOperand(n.right, thisPrecedence + 1);
      return `${left} ${n.operator.value} ${right}`;
    }
    case "UnaryExpression": {
      const n = node;
      const operandPrecedence = n.argument.type === "UnaryExpression" ? getPrecedence(n) : PRECEDENCE.ATOM;
      return n.operator.value + (n.operator.value === "not" ? " " : "") + formatOperand(n.argument, operandPrecedence);
    }
    case "CallExpression": {
      const n = node;
      const args = formatExpressionList(n.args);
      return `${formatExpression(n.callee)}(${args})`;
    }
    case "MemberExpression": {
      const n = node;
      const obj = formatOperand(n.object, PRECEDENCE.ATOM);
      let prop = formatExpression(n.property);
      if (!n.computed && n.property.type !== "Identifier" && n.property.type !== "IntegerLiteral") {
        prop = `(${prop})`;
      }
      return n.computed ? `${obj}[${prop}]` : `${obj}.${prop}`;
    }
    case "FilterExpression": {
      const n = node;
      const operand = formatOperand(n.operand, PRECEDENCE.FILTER);
      if (n.filter.type === "CallExpression") {
        return `${operand} | ${formatExpression(n.filter)}`;
      }
      return `${operand} | ${n.filter.value}`;
    }
    case "SelectExpression": {
      const n = node;
      return `${formatOperand(n.lhs, PRECEDENCE.LOGICAL_OR)} if ${formatOperand(n.test, PRECEDENCE.LOGICAL_OR)}`;
    }
    case "TestExpression": {
      const n = node;
      return `${formatOperand(n.operand, PRECEDENCE.TEST)} is${n.negate ? " not" : ""} ${n.test.value}`;
    }
    case "ArrayLiteral":
    case "TupleLiteral": {
      const elems = formatExpressionList(node.value);
      const brackets = node.type === "ArrayLiteral" ? "[]" : "()";
      return `${brackets[0]}${elems}${brackets[1]}`;
    }
    case "ObjectLiteral": {
      const entries = Array.from(node.value.entries()).map(
        ([k, v]) => `${formatExpression(k)}: ${formatExpression(v)}`
      );
      return `{${entries.join(", ")}}`;
    }
    case "SliceExpression": {
      const n = node;
      const s = n.start ? formatExpression(n.start) : "";
      const t = n.stop ? formatExpression(n.stop) : "";
      const st = n.step ? `:${formatExpression(n.step)}` : "";
      return `${s}:${t}${st}`;
    }
    case "KeywordArgumentExpression": {
      const n = node;
      return `${n.key.value}=${formatExpression(n.value)}`;
    }
    case "Ternary": {
      const n = node;
      return `${formatOperand(n.trueExpr, PRECEDENCE.LOGICAL_OR)} if ${formatOperand(
        n.condition,
        PRECEDENCE.LOGICAL_OR
      )} else ${formatOperand(n.falseExpr, PRECEDENCE.CONDITIONAL)}`;
    }
    default:
      throw new Error(`Unknown expression type: ${node.type}`);
  }
}

// src/index.ts
var Template = class {
  parsed;
  /**
   * @param {string} template The template string
   */
  constructor(template) {
    const tokens = tokenize(template, {
      lstrip_blocks: true,
      trim_blocks: true
    });
    this.parsed = parse(tokens);
  }
  render(items) {
    const env = new Environment();
    setupGlobals(env);
    if (items) {
      for (const [key, value] of Object.entries(items)) {
        env.set(key, value);
      }
    }
    const interpreter = new Interpreter(env);
    const result = interpreter.run(this.parsed);
    return result.value;
  }
  format(options) {
    return format(this.parsed, options?.indent || "	");
  }
};
return Template;
})();

/* --- интерактивы занятия --- */
"use strict";
const D = JSON.parse(document.getElementById("demo-data").textContent);
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clone = x => JSON.parse(JSON.stringify(x));
const fmt = (v, n=2) => Number(v).toLocaleString("en-US", {maximumFractionDigits:n});
const C = ["var(--cls-0)", "var(--cls-1)", "var(--cls-2)", "var(--cls-3)"];
const NS = "http://www.w3.org/2000/svg";
const metric = (value, label) => `<div class="metric"><strong>${esc(value)}</strong><span>${esc(label)}</span></div>`;
const messages = list => list.map(m=>`<div class="message" data-role="${esc(m.role)}"><strong>${esc(m.role)}</strong>${esc(m.content)}</div>`).join("");
function node(tag, attrs={}, text) {
  const n=document.createElementNS(NS,tag);
  for (const [k,v] of Object.entries(attrs)) { if ((k==="fill"||k==="stroke") && String(v).startsWith("var(")) n.style[k]=v; else n.setAttribute(k,v); }
  if(text!==undefined) n.textContent=text;
  return n;
}
function canvas(host, width, height, title) {
  const s=node("svg",{viewBox:`0 0 ${width} ${height}`,role:"img","aria-label":title});
  s.append(node("title",{},title));host.replaceChildren(s);return s;
}
function text(s,x,y,value,attrs={}) { s.append(node("text",{x,y,"font-size":14,...attrs},value)); }
function rect(s,x,y,w,h,label,color="var(--rule-strong)",fill="var(--panel-sunk)") {
  s.append(node("rect",{x,y,width:w,height:h,rx:4,stroke:color,fill,"stroke-width":1.5}));
  if(label) text(s,x+w/2,y+h/2+5,label,{"text-anchor":"middle"});
}
function line(s,x1,y1,x2,y2,color="var(--rule-strong)",dash="") { s.append(node("path",{d:`M${x1} ${y1}L${x2} ${y2}`,fill:"none",stroke:color,"stroke-width":1.5,"stroke-dasharray":dash})); }
function hostWidth(host,max=900) { return Math.min(max,Math.max(300,host.clientWidth||max)); }
function roundEven(x) { const f=Math.floor(x),d=x-f;return d===.5?(f%2===0?f:f+1):Math.round(x); }
function renderJinja(source, family, list, generation=true, thinking=false) {
  const t=D.templates[family];
  return new JinjaTemplate(source).render({messages:clone(list),bos_token:t.bos_token,eos_token:t.eos_token,
    add_generation_prompt:generation,enable_thinking:thinking,date_string:"26 Jul 2024",tools:null,tools_in_user_message:true});
}

function scheduleRequests(requests,mode="continuous",capacity=3) {
  if(!["sequential","static","continuous"].includes(mode)||capacity<1) throw Error("Invalid scheduling policy or capacity");
  const pending=clone(requests).sort((a,b)=>a.arrival-b.arrival||a.id.localeCompare(b.id));
  const waiting=[],active=[],frames=[],results={};let tick=0;
  while(pending.length||waiting.length||active.length) {
    while(pending.length&&pending[0].arrival<=tick)waiting.push(pending.shift());
    const limit=mode==="sequential"?1:capacity;
    if(mode!=="static"||!active.length)while(waiting.length&&active.length<limit){
      const r=waiting.shift();Object.assign(r,{prefill_left:r.prefill,decode_left:r.output,start:tick,first:null});active.push(r);
    }
    const work=[],finished=[];
    for(const r of active){const phase=r.prefill_left?"prefill":"decode";work.push({id:r.id,phase});
      if(phase==="prefill")r.prefill_left--;else {if(r.first===null)r.first=tick+1;r.decode_left--;if(r.decode_left===0)finished.push(r);}}
    frames.push({tick,waiting:waiting.map(r=>r.id),work});
    for(const r of finished){results[r.id]={start:r.start,first:r.first,end:tick+1,wait:r.start-r.arrival,ttft:r.first-r.arrival};active.splice(active.indexOf(r),1);}
    if(++tick>2000)throw Error("Too many scheduling steps");
  }
  return {frames,requests:results,steps:tick};
}

function cacheRequest(blocks,tokens,capacity=20,blockSize=16) {
  if(capacity<1||blockSize<1)throw Error("Cache sizes must be positive");
  if(Math.ceil(tokens.length/blockSize)>capacity)return {error:"request exceeds cache capacity",blocks:clone(blocks),hits:0,new:0,evicted:[],rows:[],matched_tokens:0};
  const keys=[];for(let end=blockSize;end<=tokens.length;end+=blockSize)keys.push(tokens.slice(0,end));
  const keyOf=k=>JSON.stringify(k),current=blocks.map(keyOf),protectedKeys=new Set(keys.map(keyOf));
  const rows=keys.map(k=>({key:k,hit:current.includes(keyOf(k))}));
  const hits=rows.filter(r=>r.hit).length,evicted=[],partial=tokens.length%blockSize?1:0;
  const evict=()=>{const i=current.findIndex(k=>!protectedKeys.has(k));if(i<0)throw Error("No evictable cache block");evicted.push(JSON.parse(current[i]));current.splice(i,1);};
  for(const k of keys){const key=keyOf(k),i=current.indexOf(key);if(i>=0)current.splice(i,1);else while(current.length+partial>=capacity)evict();current.push(key);}
  while(current.length+partial>capacity)evict();
  return {error:null,blocks:current.map(JSON.parse),hits,new:keys.length-hits,evicted,rows,matched_tokens:hits*blockSize};
}

function quantizeMatrix(weights,bits=4,granularity="tensor",groupSize=4,clipLimit=null) {
  if(![2,3,4,8].includes(bits)||!["tensor","channel","group"].includes(granularity)||groupSize<1)throw Error("Invalid quantization parameters");
  if(!weights.length||!weights[0].length||weights.some(r=>r.length!==weights[0].length||r.some(v=>!Number.isFinite(v)))||(clipLimit!==null&&clipLimit<=0))throw Error("A finite rectangular matrix and a positive range are required");
  const R=weights.length,W=weights[0].length,positions=[];
  if(granularity==="tensor")positions.push(weights.flatMap((r,i)=>r.map((_,j)=>[i,j])));
  else for(let r=0;r<R;r++){const width=granularity==="channel"?W:groupSize;for(let start=0;start<W;start+=width){const pos=[];for(let c=start;c<Math.min(start+width,W);c++)pos.push([r,c]);positions.push(pos);}}
  const codes=weights.map(r=>r.map(()=>0)),restored=clone(codes),groups=clone(codes),scales=[],zeros=[];let clipped=0;
  const qmax=2**bits-1;
  positions.forEach((pos,g)=>{const vals=pos.map(([r,c])=>weights[r][c]);let lo=Math.min(0,...vals),hi=Math.max(0,...vals);
    if(clipLimit!==null){lo=Math.max(lo,-clipLimit);hi=Math.min(hi,clipLimit);}
    const scale=hi>lo?(hi-lo)/qmax:1,zero=Math.max(0,Math.min(qmax,roundEven(-lo/scale)));
    for(const [r,c]of pos){const v=weights[r][c],raw=roundEven(v/scale)+zero,q=Math.max(0,Math.min(qmax,raw));codes[r][c]=q;restored[r][c]=scale*(q-zero);groups[r][c]=g;if(raw<0||raw>qmax)clipped++;}
    scales.push(scale);zeros.push(zero);
  });
  const errors=weights.flatMap((row,r)=>row.map((v,c)=>v-restored[r][c]));
  return {codes,restored,groups,scales,zeros,mse:errors.reduce((s,e)=>s+e*e,0)/(R*W),max_error:Math.max(...errors.map(Math.abs)),clipped,packed_bytes:Math.ceil(R*W*bits/8),metadata_bytes:scales.length*8};
}
function quantizeScalar(x,bits,limit){const qmax=2**bits-1,s=2*limit/qmax,z=roundEven(limit/s),q=Math.max(0,Math.min(qmax,roundEven(x/s)+z));return {q,s,z,restored:s*(q-z),low:-s*z,high:s*(qmax-z)};}
function multiply(w,x){return w.map(r=>r.reduce((s,v,i)=>s+v*x[i],0));}

const SECTIONS=[["hero","The service"],["requests","Requests and queue"],["templates","Chat templates"],["batching","Batches and prefixes"],["configuration","Configuration files"],["tools","Program and tools"],["quantization","Quantization"],["tradeoffs","Quality, speed, memory"],["end","Design it"]];
$("#nav").innerHTML=SECTIONS.map(([id,t],i)=>`<a href="#${id}" data-id="${id}"><span>${i?String(i).padStart(2,"0"):"·"}</span><span>${t}</span></a>`).join("");
const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)$$("#nav a").forEach(a=>a.classList.toggle("on",a.dataset.id===e.target.id));}),{rootMargin:"-10% 0px -75% 0px"});
SECTIONS.forEach(([id])=>io.observe($("#"+id)));
$("#btn-theme").onclick=()=>{const explicit=document.documentElement.dataset.theme;const dark=explicit?explicit==="dark":matchMedia("(prefers-color-scheme:dark)").matches;document.documentElement.dataset.theme=dark?"light":"dark";redrawAll();};
$("#btn-present").onclick=()=>document.body.classList.toggle("present");
let resizeTimer;addEventListener("resize",()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(redrawAll,120);});

const Q={requests:clone(D.requests),run:null,tick:0,selected:"A1",timer:null};
function rebuildRequests(reset=true){
  const spacing=+$("#q-spacing").value;
  Q.run=scheduleRequests(Q.requests.map(r=>({...r,arrival:r.arrival*spacing})),"continuous",+$("#q-capacity").value);
  if(reset)Q.tick=0;Q.tick=Math.min(Q.tick,Q.run.steps);$("#q-time").max=Q.run.steps;drawRequests();
}
function requestState(r,t=Q.tick){const z=Q.run.requests[r.id];if(z.end<=t)return "done";if(z.start<=t)return "active";if(r.arrival*+$("#q-spacing").value<=t)return "waiting";return "not arrived";}
function drawRequestFigure(){
  if(Q.guided)return drawRequestScene();
  const host=$("#request-figure"),W=hostWidth(host),mobile=W<580;
  const frame=Q.run.frames[Q.tick]||{work:[],waiting:[]};
  const sw=mobile?W-16:Math.max(280,W-370),queueCols=Math.max(1,Math.floor((sw-20)/57));
  const activeY=Math.max(112,38+Math.ceil(frame.waiting.length/queueCols)*28+18),serverH=activeY+63;
  const gpuY=mobile?75+serverH+20:20;
  const s=canvas(host,W,mobile?gpuY+132:Math.max(285,20+serverH+25),"Users, queued request objects, an active batch and one set of model weights");
  const users=["Alex","Bo","Chris","Dee"],ux=mobile?8:10,uy=mobile?8:38,uw=mobile?(W-32)/4:104;
  users.forEach((u,i)=>{const x=mobile?ux+i*(uw+5):ux,y=mobile?uy:uy+i*52;rect(s,x,y,uw,40,u,C[i]);});
  const sx=mobile?8:144,sy=mobile?75:20;
  rect(s,sx,sy,sw,serverH,null);text(s,sx+12,sy+24,"Server · queued requests");
  frame.waiting.forEach((id,i)=>{const cols=Math.max(1,Math.floor((sw-20)/57)),x=sx+12+(i%cols)*57,y=sy+38+Math.floor(i/cols)*28;rect(s,x,y,49,24,id,C[3]);});
  if(!frame.waiting.length)text(s,sx+12,sy+57,"queue is empty",{fill:"var(--ink-2)"});
  text(s,sx+12,sy+activeY,"Active batch");
  frame.work.forEach((r,i)=>rect(s,sx+12+i*(sw-24)/4,sy+activeY+14,(sw-32)/4,32,r.id,r.phase==="prefill"?C[0]:C[1]));
  const gx=mobile?8:W-205,gy=gpuY,gw=mobile?W-16:195;
  rect(s,gx,gy,gw,112,null,C[2]);text(s,gx+12,gy+24,"GPU · model weights");
  for(let r=0;r<3;r++)for(let c=0;c<8;c++)s.append(node("rect",{x:gx+14+c*18,y:gy+38+r*15,width:14,height:11,fill:C[(r+c)%4],opacity:.3+(r+c)%3*.2}));
  text(s,gx+12,gy+99,"one loaded copy",{"font-size":13});
  if(!mobile){line(s,115,133,138,133,C[0]);line(s,sx+sw+4,105,gx-4,105,C[0]);text(s,gx+12,173,"Per-request K/V");frame.work.forEach((r,i)=>{rect(s,gx+12,184+i*22,gw-24,18,r.id,C[i%4]);});}
}
function drawRequests(){
  if(!Q.run)return;$("#q-time").value=Q.tick;$("#q-clock").textContent=Q.tick;
  const frame=Q.run.frames[Q.tick]||{work:[],waiting:[]},states=Q.requests.map(r=>requestState(r));
  $("#q-stats").innerHTML=metric(states.filter(s=>s==="active"||s==="waiting").length,"requests in flight")+metric(frame.work.length,"executing")+metric(frame.waiting.length,"waiting")+metric(states.filter(s=>s==="done").length,"completed");
  $("#q-cards").innerHTML=Q.requests.map(r=>`<button class="request-card${Q.selected===r.id?" selected":""}" data-id="${r.id}" data-state="${requestState(r)}"><b>${r.id} · ${r.user}</b><span>${requestState(r)}</span></button>`).join("");
  const r=Q.requests.find(r=>r.id===Q.selected)||Q.requests[0],turns=[];
  $("#q-play").disabled=$("#q-step").disabled=!r;
  if(!r){
    if($("#request-prompt"))$("#request-prompt").textContent="The server is ready. No requests have arrived.";
    $("#request-wire").textContent="No request has been sent.";
    $("#request-stream").textContent="No response pieces yet.";
    drawRequestFigure();return;
  }
  if($("#request-prompt"))$("#request-prompt").textContent=r.user+": “"+r.prompt+"”";
  if($("#q-history").checked)turns.push({role:"user",content:`My order number is ${r.user==="Bo"?"54321":"12345"}.`},{role:"assistant",content:"How can I help with that order?"});
  turns.push({role:"user",content:r.prompt});
  $("#request-wire").textContent=`POST /v1/chat/completions\n`+JSON.stringify({model:"support-model",messages:turns,stream:true,max_tokens:128},null,2);
  const pieces=Q.run.frames.slice(0,Q.tick).filter(f=>f.work.some(w=>w.id===r.id&&w.phase==="decode")).length;
  $("#request-stream").textContent=pieces?r.words.slice(0,pieces).join(" "):`${r.user}'s request: ${requestState(r)}. No response pieces received yet.`;
  drawRequestFigure();
}
$("#q-cards").onclick=e=>{const b=e.target.closest("[data-id]");if(b){Q.selected=b.dataset.id;drawRequests();}};
$("#q-capacity").onchange=$("#q-spacing").onchange=()=>{stopQueue();rebuildRequests();};
$("#q-history").onchange=drawRequests;
$("#q-time").oninput=e=>{Q.tick=+e.target.value;drawRequests();};
$("#q-step").onclick=()=>{Q.tick=Math.min(Q.run.steps,Q.tick+1);drawRequests();};
function stopQueue(){clearInterval(Q.timer);Q.timer=null;$("#q-play").textContent="Play";}
$("#q-play").onclick=()=>{if(Q.timer){stopQueue();return;}if(Q.tick>=Q.run.steps)Q.tick=0;$("#q-play").textContent="Pause";Q.timer=setInterval(()=>{Q.tick++;drawRequests();if(Q.tick>=Q.run.steps)stopQueue();},650);};
$("#q-reset").onclick=()=>{stopQueue();Q.requests=clone(D.requests);Q.selected="A1";rebuildRequests();};
$("#q-add").onclick=()=>{if(Q.requests.length>=18){$("#request-stream").textContent="This classroom view holds 18 requests. Reset to start another burst.";return;}
  const user=$("#q-user").value,r=clone(D.requests.find(x=>x.user===user));r.id="N"+(Q.requests.filter(x=>x.id.startsWith("N")).length+1);r.arrival=Q.tick/+$("#q-spacing").value;Q.requests.push(r);Q.selected=r.id;rebuildRequests(false);};

const J={part:"role",branch:1};
const anatomyLines=[
  [["loop","{%- for message in messages %}"]],
  [[null,"{{- "],["boundary","'<|im_start|>'"],[null," + "],["role","message['role']"],[null," + '\\n' + "],["content","message['content']"],[null," + "],["ending","'<|im_end|>\\n'"],[null," }}"]],
  [["loop","{%- endfor %}"]],
  [["prefix","{%- if add_generation_prompt %}"]],
  [["prefix","{{- '<|im_start|>assistant\\n' }}"]],
  [["thinking","{%- if not enable_thinking %}{{- '<think>\\n\\n</think>\\n\\n' }}{%- endif %}"]],
  [["prefix","{%- endif %}"]]
];
function highlightJinja(part){
  J.part=part;
  $$("#template-anatomy [data-jinja]").forEach(n=>{const active=n.dataset.jinja===part||(part==="loop"&&n.closest("#jinja-output")&&n.dataset.completed==="true");n.classList.toggle("jinja-active",active);if(n.tagName==="BUTTON")n.setAttribute("aria-pressed",String(active));});
  $("#jinja-explanation").innerHTML=TXT("jinja-"+part);
}
function drawJinjaAnatomy(){
  $("#jinja-source").innerHTML=anatomyLines.map(line=>line.map(([part,value])=>part?`<button class="jinja-piece" data-jinja="${part}" aria-label="${part}: ${esc(value)}">${esc(value)}</button>`:esc(value)).join("")).join("\n");
  const piece=(part,value,completed=false)=>`<span data-jinja="${part}" data-completed="${completed}">${esc(value)}</span>`;
  $("#jinja-output").innerHTML=D.conversations.history.messages.map(m=>piece("boundary","<|im_start|>",true)+piece("role",m.role,true)+"\n"+piece("content",m.content,true)+piece("ending","<|im_end|>\n",true)).join("")+piece("prefix","<|im_start|>assistant\n")+piece("thinking","<think>\n\n</think>\n\n");
  highlightJinja(J.part);
}
$("#template-anatomy").addEventListener("click",e=>{const n=e.target.closest("[data-jinja]");if(n)highlightJinja(n.dataset.jinja);});
$("#jinja-source").addEventListener("mouseover",e=>{const n=e.target.closest("[data-jinja]");if(n)highlightJinja(n.dataset.jinja);});
$("#jinja-source").addEventListener("focusin",e=>{const n=e.target.closest("[data-jinja]");if(n)highlightJinja(n.dataset.jinja);});
function currentExcerpt(key,source){
  const lines=source.split("\n"),needle=key==="qwen35"?'elif message.role == "user"':key==="ministral3"?"{{- '[INST]' -}}":'if message.role == "user"';
  const start=lines.findIndex(line=>line.includes(needle));return lines.slice(start,start+(key==="ministral3"?3:2)).join("\n");
}
function drawCurrentTemplates(){
  $("#current-messages").innerHTML=messages(D.conversations.system.messages);
  for(const side of ["left","right"]){const key=$("#current-"+side).value,f=D.current_templates[key];
    $("#current-"+side+"-note").innerHTML=TXT("current-"+key);
    $("#current-"+side+"-code").textContent=currentExcerpt(key,f.original);
    $("#current-"+side+"-output").textContent=f.rendered.system.on;
    $("#current-"+side+"-meta").innerHTML=`<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.model)} · source</a><br>Revision: ${esc(f.revision)}<br>Retrieved: ${esc(f.retrieved)}<br>SHA-256: ${esc(f.sha256)}`;
    $("#current-"+side+"-full").textContent=f.original;
  }
}
for(const side of ["left","right"])$("#current-"+side).onchange=drawCurrentTemplates;
function renderBranch(message){return new JinjaTemplate(D.template_branch.source).render({messages:[clone(message)],eos_token:"</s>"});}
function drawBranches(){
  const c=D.template_branch.cases[J.branch],ranges={user:[1,2],assistant:[3,4],system:[5,6],critic:[7,8]},range=ranges[c.role];
  $("#branch-source").innerHTML=D.template_branch.source.split("\n").map((line,i)=>`<span class="branch-line${i>=range[0]&&i<=range[1]?" jinja-active":""}">${esc(line)}</span>`).join("\n");
  $("#branch-input").textContent=JSON.stringify({role:c.role,content:c.content},null,2);
  $("#branch-path").innerHTML=TXT("branch-trace-"+c.role);
  const out=$("#branch-output");try{out.textContent=renderBranch({role:c.role,content:c.content});out.classList.remove("error");}catch(e){out.textContent="Jinja error: "+e.message;out.classList.add("error");}
  $$("#branch-roles button").forEach(n=>{const active=+n.dataset.branch===J.branch;n.classList.toggle("on",active);n.setAttribute("aria-pressed",String(active));});
}
$("#branch-roles").onclick=e=>{const b=e.target.closest("[data-branch]");if(b){J.branch=+b.dataset.branch;drawBranches();}};

const T={family:"qwen3",case:"history",compare:"qwen25",target:"qwen3",edited:"",part:null};
const variant=()=>!$("#t-generation").checked?"off":$("#t-thinking").checked?"thinking":"on";
function markTemplate(value){
  const regex=/(<\|[^>]+\|>|<\/?think>|\[\/?INST\]|<s>|<\/s>|\b(?:system|user|assistant)\b)/g;
  return value.split(regex).filter(Boolean).map(t=>{let part="content";if(/^(system|user|assistant)$/.test(t))part="role";else if(/im_end|eot_id|<\/s>|\[\/INST\]/.test(t))part="ending";else if(regex.test(t))part="boundary";regex.lastIndex=0;return `<span data-part="${part}" class="part-${part}${T.part===part?" part-hl":""}">${esc(t)}</span>`;}).join("");
}
function drawTemplateParts(){
  const host=$("#template-parts"),W=hostWidth(host),compact=W<650,H=compact?210:140,s=canvas(host,W,H,"An actual user message broken into format-specific delimiters and content");
  const f="qwen3",parts=f==="mistral"?[[" [INST] ","user role is implicit"],["Where is order 12345?","content"],[" [/INST]","end of instruction"]]:f==="llama"?[["<|start_header_id|>","message header"],["user<|end_header_id|>","role and header end"],["Where is order 12345?","content"],["<|eot_id|>","end of turn"]]:[["<|im_start|>","message start"],["user","role"],["Where is order 12345?","content"],["<|im_end|>","message end"]];
  text(s,8,20,compact?"A user message, in parts":"Read the parts of the serialized user message",{"font-size":15});
  const cols=compact?2:parts.length,cw=(W-16)/cols;
  const colors=f==="mistral"?[C[0],C[2],C[1]]:[C[0],C[3],C[2],C[1]];
  parts.forEach(([token,label],i)=>{const x=8+i%cols*cw,y=40+Math.floor(i/cols)*80;rect(s,x,y,cw-8,38,null,colors[i]);text(s,x+8,y+24,token,{"font-size":token.length>20?12:13});text(s,x+5,y+60,label,{"font-size":13,fill:"var(--ink-2)"});});
}
function drawTokens(){
  T.target=$("#t-target").value;
  const entry=D.tokenization[T.target][T.edited],native=D.templates[T.target].rendered[T.case][variant()];
  $("#template-token-stats").innerHTML=entry?metric(entry.ids.length,"target tokenizer tokens")+metric(T.edited===native?"same input":"changed input","compared with target checkpoint format"):metric("edited text","tokenize arbitrary edits in the notebook");
  $("#template-token-ids").innerHTML=entry?entry.ids.map((id,i)=>`<span class="token-piece"><b>${id}</b><span>${esc(entry.pieces[i].replace(/\n/g,"↵\n"))}</span></span>`).join(""):"No saved tokenization for this exact edited text. The rendered text above is still computed by the Jinja engine.";
  $("#template-outcome").hidden=true;
}
function renderEditor(){
  const out=$("#template-edited-output");
  try{T.edited=renderJinja($("#template-editor").value,T.family,D.conversations[T.case].messages,$("#t-generation").checked,$("#t-thinking").checked);out.innerHTML=markTemplate(T.edited);out.classList.remove("error");}
  catch(e){T.edited="";out.textContent="Jinja error: "+e.message;out.classList.add("error");}
  drawTokens();
}
function drawTemplates(restore=false){
  T.family=$("#t-family").value;T.case=$("#t-case").value;T.compare=$("#t-compare").value;
  const f=D.templates[T.family],other=D.templates[T.compare];
  $("#template-messages").innerHTML=messages(D.conversations[T.case].messages);
  $("#template-source-title").textContent=f.model;$("#template-compare-title").textContent=other.model;
  $("#template-source-output").innerHTML=markTemplate(f.rendered[T.case][variant()]);
  $("#template-compare-output").innerHTML=markTemplate(other.rendered[T.case][variant()]);
  $("#t-thinking-label").hidden=T.family!=="qwen3"&&T.compare!=="qwen3";
  if(restore)$("#template-editor").value=f.teaching;
  $("#template-original").textContent=f.original;
  $("#template-source-info").innerHTML=`<a href="${esc(f.url)}" target="_blank" rel="noopener">Checkpoint source</a><br>Snapshot: ${esc(f.revision)}<br>Template SHA-256: ${esc(f.sha256)}<br>Compact version: text-only, optional leading system message, alternating user/assistant turns. Fixed date for reproducibility.`;
  $("#template-check").textContent="";$("#template-check").classList.remove("error");drawTemplateParts();renderEditor();
}
$("#t-family").onchange=()=>drawTemplates(true);
for(const id of ["#t-case","#t-compare","#t-generation","#t-thinking"])$(id).onchange=()=>drawTemplates(false);
$("#t-target").onchange=drawTokens;$("#t-render").onclick=renderEditor;
let editorTimer;$("#template-editor").oninput=()=>{clearTimeout(editorTimer);$("#template-check").textContent="";editorTimer=setTimeout(renderEditor,250);};
$("#t-restore").onclick=()=>drawTemplates(true);
$("#t-exercise").onclick=()=>{$("#template-editor").value="{# Write a text-only template matching the selected checkpoint. #}\n{%- for message in messages %}\n    {{- message['content'] }}\n{%- endfor %}";renderEditor();$("#template-check").classList.remove("error");$("#template-check").textContent="Add the checkpoint's role boundaries, message endings and assistant prefix. Check all conversations and generation/thinking modes.";};
$("#t-drop-ending").onclick=()=>{const ending=T.family==="llama"?"<|eot_id|>":T.family==="mistral"?"eos_token":"<|im_end|>";$("#template-editor").value=$("#template-editor").value.split(ending).join(T.family==="mistral"?"''":"");renderEditor();};
$("#t-check").onclick=()=>{
  const reports=[];let ok=true;
  for(const [key,conv]of Object.entries(D.conversations))for(const mode of ["on","off","thinking"]){
    try{const expected=D.templates[T.family].rendered[key][mode],actual=renderJinja($("#template-editor").value,T.family,conv.messages,mode!=="off",mode==="thinking"),match=actual===expected;ok=ok&&match;
      if(!match){let index=0;while(index<actual.length&&actual[index]===expected[index])index++;reports.push(`✗ ${conv.label}/${mode}: first difference at character ${index+1}`);}
    }catch(e){ok=false;reports.push("✗ "+conv.label+"/"+mode+": "+e.message);}
  }
  $("#template-check").textContent=ok?"✓ All 9 conversation/mode cases match the checkpoint snapshot.":reports.join(" · ");$("#template-check").classList.toggle("error",!ok);
};
$("#template-legend").onclick=e=>{const b=e.target.closest("[data-part]");if(b){T.part=T.part===b.dataset.part?null:b.dataset.part;$$("#template-legend button").forEach(n=>n.classList.toggle("on",n.dataset.part===T.part));drawTemplates(false);}};
$("#t-outcome").onclick=()=>{const native=D.templates[T.target].rendered[T.case][variant()];const key=T.edited===native?"native":T.family===T.target?"changed":"foreign";$("#template-outcome").hidden=false;$("#template-outcome").textContent="Authored illustration · no model run: "+D.template_examples[key]+" A real comparison must hold weights, target tokenizer, prompts and generation settings fixed.";};

const B={mode:"continuous",tick:0,revealed:false};
function drawBatching(){
  const capacity=+$("#batch-capacity").value,runs=Object.fromEntries(["sequential","static","continuous"].map(m=>[m,scheduleRequests(D.requests,m,capacity)]));
  const run=runs[B.mode],host=$("#batch-timeline"),W=hostWidth(host),left=49,top=43,cw=(W-left-8)/run.steps,rh=36;
  const s=canvas(host,W,top+rh*D.requests.length+55,"Request timeline: blue prefill, orange decode, empty waiting or finished");
  text(s,8,19,B.mode+(W<550?" · conditional steps":" scheduling · conditional steps"),{"font-size":15});
  for(let t=0;t<run.steps;t++){if(run.steps<22||t%2===0)text(s,left+(t+.5)*cw,36,t,{"font-size":12,"text-anchor":"middle"});}
  D.requests.forEach((r,i)=>{const y=top+i*rh;text(s,4,y+22,r.id,{"font-size":14});
    for(const f of run.frames){const w=f.work.find(w=>w.id===r.id),x=left+f.tick*cw;
      s.append(node("rect",{x:x+1,y,width:Math.max(1,cw-2),height:rh-5,fill:w?(w.phase==="prefill"?C[0]:C[1]):"var(--panel-sunk)",stroke:"var(--rule)"}));
      if(!w&&r.arrival<=f.tick&&run.requests[r.id].start>f.tick)s.append(node("circle",{cx:x+cw/2,cy:y+(rh-5)/2,r:2.2,fill:C[3]}));
    }});
  if(W<550){text(s,8,top+rh*D.requests.length+17,"Blue: prompt · orange: output",{"font-size":12});text(s,8,top+rh*D.requests.length+36,"Purple dot: waiting in queue",{"font-size":12});}
  else text(s,8,top+rh*D.requests.length+20,"Blue: prompt · orange: output · purple dot: queued",{"font-size":13});
  B.tick=Math.min(B.tick,run.steps-1);$("#batch-time").max=run.steps-1;$("#batch-time").value=B.tick;$("#batch-clock").textContent=B.tick;
  const frame=run.frames[B.tick];$("#batch-active").innerHTML=frame.work.map(w=>`<div class="message"><strong>${w.id}</strong>${w.phase}</div>`).join("")+(frame.waiting.length?`<div class="message"><strong>Waiting</strong>${frame.waiting.join(", ")}</div>`:"");
  const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
  $("#batch-stats").innerHTML=metric(run.steps,"conditional steps to finish")+metric(fmt(mean(Object.values(run.requests).map(r=>r.wait))),"mean queue wait · steps")+metric(fmt(mean(Object.values(run.requests).map(r=>r.ttft))),"mean time to first output · steps");
  $("#batch-comparison").innerHTML=`<table><thead><tr><th>Policy</th><th>Finish · steps</th><th>Mean wait</th><th>Mean first output</th></tr></thead><tbody>${Object.entries(runs).map(([m,r])=>`<tr class="${B.mode===m?"selected":""}"><td>${m}</td><td>${r.steps}</td><td>${fmt(mean(Object.values(r.requests).map(z=>z.wait)))}</td><td>${fmt(mean(Object.values(r.requests).map(z=>z.ttft)))}</td></tr>`).join("")}</tbody></table>`;
}
$("#batch-modes").onclick=e=>{const b=e.target.closest("[data-mode]");if(b){B.mode=b.dataset.mode;$$("#batch-modes button").forEach(n=>n.classList.toggle("on",n===b));B.tick=0;drawBatching();}};
$("#batch-capacity").onchange=()=>{B.tick=0;drawBatching();};$("#batch-time").oninput=e=>{B.tick=+e.target.value;drawBatching();};
$("#batch-reveal").onclick=()=>{B.revealed=true;$("#batch-results").hidden=false;drawBatching();$("#batch-reveal").textContent=$("#batch-bet").value==="continuous"?"Continuous batching admits replacements":"Compare when each new request is admitted";};

const K={blocks:[],replicas:[[]],currentReplica:0,last:null,history:[],sequence:0,ids:new Map(),nextId:1};
const blockId=k=>{const key=JSON.stringify(k);if(!K.ids.has(key))K.ids.set(key,K.nextId++);return K.ids.get(key);};
function previewCache(){const c=D.cache.cases[$("#cache-case").value];$("#cache-messages").innerHTML=messages(c.messages);$("#cache-rendered").innerHTML=markTemplate(c.text);}
function drawCache(){
  const host=$("#prefix-cache"),W=hostWidth(host),result=K.last;
  const lastCase=K.history.length?D.cache.cases[K.history[K.history.length-1].key]:null;
  const cols=Math.max(2,Math.floor((W-12)/118)),rows=result&&!result.error?Math.ceil((result.rows.length+(lastCase.tokens.length%16?1:0))/cols):1;
  const s=canvas(host,W,Math.max(130,55+rows*93),"Cached KV blocks keyed by all preceding tokens");
  text(s,8,20,result?"Last request lookup":"Send a request to populate the cache",{"font-size":15});
  if(result&&!result.error){const lastCase=D.cache.cases[K.history[K.history.length-1].key];
    const cells=[...result.rows.map((r,i)=>({...r,from:i*16,to:(i+1)*16,partial:false})),...(lastCase.tokens.length%16?[{key:[],hit:false,from:Math.floor(lastCase.tokens.length/16)*16,to:lastCase.tokens.length,partial:true}]:[])];
    cells.forEach((r,i)=>{const x=7+i%cols*(W-14)/cols,y=40+Math.floor(i/cols)*93,w=(W-14)/cols-7,color=r.partial?C[1]:r.hit?C[2]:C[0];
      rect(s,x,y,w,72,null,color);text(s,x+8,y+20,r.partial?"partial":`block ${blockId(r.key)}`,{"font-size":13});
      text(s,x+8,y+41,`tokens ${r.from+1}–${r.to}`,{"font-size":12});
      const ids=lastCase.tokens.slice(r.from,r.to);text(s,x+8,y+61,ids.slice(0,2).join(" · ")+(ids.length>2?" …":""),{"font-size":11});
      const title=node("title",{},lastCase.pieces.slice(r.from,r.to).join(""));s.lastChild.append(title);
    });
  }else if(result?.error)text(s,8,58,"Request exceeds cache capacity.",{fill:"var(--bad)","font-size":W<550?13:14});
  $("#cache-memory").innerHTML=K.blocks.map((key,i)=>`<button class="cache-block" data-index="${i}">Block ${blockId(key)}<span>prefix through token ${key.length}</span><span>${i===0?"oldest":i===K.blocks.length-1?"newest":"cached"}</span></button>`).join("");
  $("#cache-replica-map").innerHTML=K.replicas.map((blocks,i)=>`<div class="message"><strong>Replica ${i+1}${K.last&&i===K.currentReplica?" · latest lookup":""}</strong>One weight copy · ${blocks.length} cached full blocks</div>`).join("");
  $("#cache-stats").innerHTML=metric(K.blocks.length+" / "+$("#cache-capacity").value,"stored full blocks / capacity")+metric(result?.hits||0,"full blocks reused")+metric(result?.matched_tokens||0,"prompt tokens reused")+metric(result?.evicted.length||0,"blocks evicted this lookup");
}
function sendCache(){
  const key=$("#cache-case").value,c=D.cache.cases[key],count=+$("#cache-replicas").value;
  K.currentReplica=$("#cache-routing").value==="sticky"?(key.startsWith("b")?1:0)%count:K.history.length%count;
  const result=cacheRequest(K.replicas[K.currentReplica],c.tokens,+$("#cache-capacity").value,16);
  K.last=result;K.blocks=result.blocks;K.replicas[K.currentReplica]=result.blocks;K.history.push({key,replica:K.currentReplica,hits:result.hits,new:result.new,error:result.error});
  const bet=+$("#cache-bet").value;
  $("#cache-feedback").textContent=result.error?`Needs ${Math.ceil(c.tokens.length/16)} blocks including the partial block; this capacity is too small.`:`${bet===result.hits?"✓":"✗"} Predicted ${bet}; reused ${result.hits} full blocks. ${result.new} new full blocks. ${result.evicted.length} evicted.`;
  $("#cache-feedback").classList.toggle("error",!!result.error);
  $("#cache-log").textContent=K.history.map(h=>`${D.cache.cases[h.key].label} → replica ${h.replica+1}: ${h.error?"cannot fit":`${h.hits} hit / ${h.new} new`}`).join(" · ");drawCache();
}
function resetCache(){K.blocks=[];K.replicas=Array.from({length:+$("#cache-replicas").value},()=>[]);K.currentReplica=0;K.last=null;K.history=[];K.sequence=0;K.ids.clear();K.nextId=1;$("#cache-feedback").textContent="";$("#cache-log").textContent="";drawCache();}
$("#cache-case").onchange=previewCache;$("#cache-send").onclick=sendCache;$("#cache-reset").onclick=resetCache;$("#cache-capacity").onchange=resetCache;
$("#cache-replicas").onchange=$("#cache-routing").onchange=resetCache;
$("#cache-sequence").onclick=()=>{const sequence=["a0","b0","a1","b1","a1","aedit","system"];$("#cache-case").value=sequence[K.sequence++%sequence.length];previewCache();sendCache();};
$("#cache-memory").onclick=e=>{const b=e.target.closest("[data-index]");if(b){const key=K.blocks[+b.dataset.index];$("#cache-feedback").textContent=`Block ${blockId(key)} key includes the full preceding token prefix: `+key.join(", ");}};

const F={file:"architecture",selected:"num_key_value_heads",exploring:false,guideIndex:0};
const CONFIG_EXPLANATIONS={
  hidden_size:"Each position has this many hidden coordinates. Saved projection and embedding shapes depend on it.",
  num_hidden_layers:"The checkpoint repeats the decoder block this many times. Each layer stores its own keys and values.",
  num_attention_heads:"The hidden width is split across query heads. Compare this count with the smaller number of KV heads.",
  num_key_value_heads:"Grouped-query attention shares keys and values across query heads. This count directly enters the KV-cache size.",
  max_position_embeddings:"Checkpoint context configuration. The runtime limit is set separately; changing this number alone does not establish model quality at a longer context.",
  rope_theta:"The base of the rotary position frequencies. It belongs to the checkpoint positional configuration.",
  vocab_size:"Number of embedding rows. Token IDs index this matrix; a foreign tokenizer can change both IDs and meaning.",
  torch_dtype:"The dtype recorded in this checkpoint. The launch recipe below explicitly requests float16 for its runtime example.",
  add_generation_prompt:"This branch appends an unfinished assistant header so generation continues as the assistant.",
  tools:"This branch inserts available tool definitions into the serialized prompt when tools are supplied.",
  model_id:"The checkpoint identifier to load into the vLLM server. The command starts a serving process for this model.",
  generation_config:"Use vLLM generation defaults. The example request sets its output cap and temperature separately.",
  do_sample:"The checkpoint defaults enable sampling. Runtime and request overrides determine the actual decoding settings.",
  top_p:"Nucleus sampling default stored in the checkpoint. The request can supply a different value.",
  top_k:"Top-k sampling default stored in the checkpoint. Inspect runtime support and overrides for the actual request.",
  chat_template:"The checkpoint template serializes messages automatically for the chat endpoint. A template override changes that serialization.",
  eos_token_id:"This token can terminate generation according to the runtime and generation settings. A message delimiter and an end-of-generation token can differ.",
  temperature:"A sampling parameter. The example request fixes it to zero to reduce sampling variation.",
  max_model_len:"Runtime context limit: account for the input and generated output. It must agree with the model configuration and available memory.",
  max_num_seqs:"Maximum sequences handled by the runtime scheduler at a time. Requests can still wait in a queue.",
  gpu_memory_utilization:"Runtime executor memory budget as a fraction of GPU memory. This is different from the occupied-memory values on a benchmark graph.",
  max_tokens:"Output cap for this example request. Check input length plus the cap against the runtime context limit.",
  num_ctx:"Ollama runtime context setting for the model recipe.",
  num_predict:"Ollama generation output cap for this recipe.",
  SYSTEM:"Default system instruction in the Ollama recipe. It becomes part of the formatted conversation.",
  FROM:"The base model used by the Ollama recipe. A tag must resolve to the intended model and weight format.",
  TEMPLATE:"Ollama uses Go template syntax in Modelfile TEMPLATE. Inspect the actual model template with ollama show --modelfile.",
};
const CONFIG_FIELDS={
  architecture:["hidden_size","num_hidden_layers","num_attention_heads","num_key_value_heads","max_position_embeddings","rope_theta","vocab_size","torch_dtype"],
  tokenizer:["chat_template","add_generation_prompt","tools"],
  generation:["do_sample","eos_token_id","temperature","top_p","top_k"],
  server:["model_id","torch_dtype","max_model_len","max_num_seqs","gpu_memory_utilization","generation_config"],
  ollama:["FROM","SYSTEM","num_ctx","num_predict","temperature"]
};
function jsonConfigLines(value){
  const entries=Object.entries(value);
  return [{key:null,text:"{"},...entries.map(([key,value],i)=>({key,text:`  ${JSON.stringify(key)}: ${JSON.stringify(value)}${i<entries.length-1?",":""}`})),{key:null,text:"}"}];
}
function configLines(){
  const context=+$("#config-context").value,output=+$("#config-output").value,active=+$("#config-active").value;
  if(F.file==="architecture")return jsonConfigLines(D.model_config);
  if(F.file==="tokenizer")return D.templates.qwen25.original.split("\n").map(text=>({text,key:text.includes("for message in messages")?"chat_template":text.includes("if add_generation_prompt")?"add_generation_prompt":text.trim()==="{%- if tools %}"?"tools":null}));
  if(F.file==="generation")return jsonConfigLines(D.generation_config);
  if(F.file==="server")return [
    {key:"model_id",text:`vllm serve ${D.config_model} \\`},
    {key:"torch_dtype",text:"  --dtype float16 \\"},
    {key:"max_model_len",text:`  --max-model-len ${context} \\`},
    {key:"max_num_seqs",text:`  --max-num-seqs ${active} \\`},
    {key:"gpu_memory_utilization",text:"  --gpu-memory-utilization 0.75 \\"},
    {key:"generation_config",text:"  --generation-config vllm"}
  ];
  return [{key:"FROM",text:"FROM qwen2.5:0.5b"},{key:"SYSTEM",text:"SYSTEM Answer support questions briefly."},{key:"num_ctx",text:`PARAMETER num_ctx ${context}`},{key:"num_predict",text:`PARAMETER num_predict ${output}`},{key:"temperature",text:"PARAMETER temperature 0"}];
}
function drawConfigDocument(){
  const code=$("#config-code"),previous=code.scrollTop,changed=F.documentFile!==F.file||F.documentField!==F.selected;
  const focusKey=code.contains(document.activeElement)?document.activeElement.dataset.key:null;
  code.innerHTML=configLines().map(({key,text})=>{
    const selectable=CONFIG_FIELDS[F.file].includes(key),tag=selectable?"button":"span";
    return `<${tag} class="config-line${F.selected===key?" on":""}"${selectable?` data-key="${esc(key)}" aria-pressed="${F.selected===key}"${F.exploring?"":" disabled"}`:""}>${esc(text)}</${tag}>`;
  }).join("\n");
  code.scrollTop=previous;
  if(changed){const selected=code.querySelector(".on");if(selected){const top=selected.getBoundingClientRect().top-code.getBoundingClientRect().top+code.scrollTop;if(top<code.scrollTop||top+selected.offsetHeight>code.scrollTop+code.clientHeight)code.scrollTop=Math.max(0,top-code.clientHeight/2);}else code.scrollTop=0;}
  if(focusKey)code.querySelector(`[data-key="${focusKey}"]`)?.focus({preventScroll:true});
  F.documentFile=F.file;F.documentField=F.selected;
  const source=D.templates.qwen25,url=source.url.replace(/tokenizer_config\.json$/,F.file==="architecture"?"config.json":F.file==="generation"?"generation_config.json":"tokenizer_config.json");
  $("#config-origin").innerHTML=TXT("config-origin-"+F.file);
  $("#config-purpose").innerHTML=TXT("config-purpose-"+F.file)+TXT(F.file==="server"?"config-source-server":F.file==="ollama"?"config-source-ollama":"config-source-checkpoint",{url});
  $$("#config-files button").forEach(n=>{const on=n.dataset.file===F.file;n.classList.toggle("on",on);n.setAttribute("aria-pressed",String(on));});
  $("#config-budget").hidden=!F.exploring&&F.guideIndex===0;
  $("#config-model-detail").hidden=F.file!=="architecture";
}

function drawConfigFigure(){
  const h=$("#model-config"),W=hostWidth(h),small=W<550,s=canvas(h,W,small?310:280,"Qwen hidden columns, query and KV head shapes, and repeated decoder blocks"),c=D.model_config;
  const hs=c.hidden_size,heads=c.num_attention_heads,kv=c.num_key_value_heads,dim=hs/heads;
  text(s,8,22,`${small?"Qwen":"Qwen checkpoint"} · ${c.num_hidden_layers} decoder layers`,{"font-size":16});
  const cols=small?4:6,cw=(W-32)/cols;
  for(let i=0;i<cols;i++){
    text(s,16+i*cw+cw/2,52,["Where","is","order","12345","?","…"][i],{"font-size":14,"text-anchor":"middle"});
    rect(s,16+i*cw,67,cw-12,63,null,F.selected==="hidden_size"?C[1]:C[0]);
    for(let r=0;r<4;r++)line(s,22+i*cw,79+r*12,16+i*cw+cw-18,79+r*12,C[0]);
  }
  text(s,16,153,small?`hidden=${hs} · head=${dim}`:`${hs} coordinates per position · head dimension ${dim}`,{"font-size":13});
  rect(s,16,170,W-32,38,`${heads} query heads · ${kv} KV heads`,F.selected==="num_key_value_heads"?C[1]:C[3]);
  text(s,16,234,`K: [${kv}, T, ${dim}]    V: [${kv}, T, ${dim}]`,{"font-size":small?13:15});
  text(s,16,259,`× ${c.num_hidden_layers} layers · FP16 = 2 bytes per number`,{"font-size":13});
  if(small)text(s,16,287,"T = processed input + output",{"font-size":12});
}
function drawConfiguration(){
  const c=D.model_config,input=+$("#config-input").value,output=+$("#config-output").value,limit=+$("#config-context").value,active=+$("#config-active").value;
  $("#config-input-label").textContent=fmt(input,0);drawConfigDocument();
  $("#config-explanation").textContent=CONFIG_EXPLANATIONS[F.selected]||"A checkpoint configuration field. Inspect the saved model and runtime documentation before changing it.";
  const perToken=2*c.num_hidden_layers*c.num_key_value_heads*(c.hidden_size/c.num_attention_heads)*2,total=perToken*(input+output)*active;
  $("#config-stats").innerHTML=metric(fmt(perToken/1024)+" KiB","FP16 KV per token, per request")+metric(fmt(total/2**20)+" MiB","KV upper bound at these request caps")+metric(fmt(input+output,0)+" / "+fmt(limit,0),"input + output cap / runtime limit");
  const fit=input+output<=limit;$("#config-fit").textContent=fit?"Fits the configured runtime context limit. Model quality at this context and runtime workspace still need validation.":"Input plus output cap exceeds the runtime context limit. Shorten the input or output, or choose a supported larger limit.";$("#config-fit").classList.toggle("error",!fit);drawConfigFigure();
}
$("#config-files").onclick=e=>{const b=e.target.closest("[data-file]");if(b){F.file=b.dataset.file;F.selected=({architecture:"num_key_value_heads",tokenizer:"chat_template",generation:"temperature",server:"max_model_len",ollama:"num_ctx"})[F.file];$$("#config-files button").forEach(n=>n.classList.toggle("on",n===b));drawConfiguration();}};
$("#config-code").onclick=e=>{const b=e.target.closest("[data-key]");if(b&&F.exploring&&CONFIG_FIELDS[F.file].includes(b.dataset.key)){F.selected=b.dataset.key;drawConfiguration();}};
for(const id of ["#config-context","#config-output","#config-active"])$(id).onchange=drawConfiguration;
$("#config-input").oninput=drawConfiguration;
$("#config-model-detail").addEventListener("toggle",()=>{if($("#config-model-detail").open)drawConfigFigure();});

const ORDERS={"12345":{status:"in_transit",eta:"Friday"},"54321":{status:"delivered",eta:null}};
const TOOL_SCHEMA={type:"function",function:{name:"get_order_status",description:"Read the local example order database",parameters:{type:"object",properties:{order_id:{type:"string"}},required:["order_id"],additionalProperties:false}}};
let validatedCall=null;
function resetTool(){
  const id=$("#tool-order").value,mode=$("#tool-mode").value;
  $("#tool-user").innerHTML=messages([{role:"user",content:`Where is order ${id}?`}]);
  $("#tool-raw").value=mode==="text"?`I will check the status of order ${id}.`:JSON.stringify(mode==="json"?{order_id:id,intent:"track_order"}:{name:"get_order_status",arguments:{order_id:id}},null,2);
  $("#tool-schema").textContent=JSON.stringify({schema:TOOL_SCHEMA,database:ORDERS},null,2);invalidateTool();
}
function invalidateTool(){validatedCall=null;$("#tool-execute").disabled=true;$("#tool-feedback").textContent="";$("#tool-steps").innerHTML="";}
function validateTool(raw,mode){
  if(mode==="text")return {ok:false,error:"Plain text has no agreed machine-readable fields in this example."};
  let obj;try{obj=JSON.parse(raw);}catch(e){return {ok:false,error:"JSON syntax: "+e.message};}
  if(!obj||Array.isArray(obj)||typeof obj!=="object")return {ok:false,error:"root: expected an object"};
  if(mode==="json"){
    if(typeof obj.order_id!=="string")return {ok:false,error:"order_id: expected a string"};
    if(obj.intent!=="track_order")return {ok:false,error:"intent: expected track_order"};
    if(Object.keys(obj).some(k=>!["order_id","intent"].includes(k)))return {ok:false,error:"root: unknown field"};
    return {ok:true,object:obj,call:null};
  }
  if(Object.keys(obj).some(k=>!["name","arguments"].includes(k)))return {ok:false,error:"root: unknown field"};
  if(obj.name!=="get_order_status")return {ok:false,error:"name: unknown function"};
  if(!obj.arguments||Array.isArray(obj.arguments)||typeof obj.arguments!=="object"||typeof obj.arguments.order_id!=="string")return {ok:false,error:"arguments.order_id: expected a string"};
  if(Object.keys(obj.arguments).some(k=>k!=="order_id"))return {ok:false,error:"arguments: unknown field"};
  return {ok:true,object:obj,call:obj};
}
$("#tool-order").onchange=$("#tool-mode").onchange=resetTool;$("#tool-reset").onclick=resetTool;$("#tool-raw").oninput=invalidateTool;
$("#tool-parse").onclick=()=>{const r=validateTool($("#tool-raw").value,$("#tool-mode").value);validatedCall=r.call||null;$("#tool-execute").disabled=!validatedCall;$("#tool-feedback").classList.toggle("error",!r.ok);
  $("#tool-feedback").textContent=r.ok?(r.call?"✓ Parsed and validated. The application can now execute this named function.":"✓ JSON fields match the example schema. The order's status has not been checked."):r.error;
  $("#tool-steps").innerHTML=r.ok?`<div class="tool-step"><h3>Parsed ${r.call?"tool call":"fields"}</h3><pre>${esc(JSON.stringify(r.object,null,2))}</pre></div>`:"";};
$("#tool-execute").onclick=()=>{if(!validatedCall)return;const id=validatedCall.arguments.order_id,result=ORDERS[id]?{order_id:id,...ORDERS[id]}:{error:"order not found",order_id:id};
  const answer=result.error?`I could not find order ${id}. Please check the order number.`:result.status==="delivered"?`Order ${id} has been delivered.`:`Order ${id} is in transit. Estimated arrival: ${result.eta}.`;
  $("#tool-steps").insertAdjacentHTML("beforeend",`<div class="tool-step"><h3>Application result</h3><pre>${esc(JSON.stringify({role:"tool",content:result},null,2))}</pre></div><div class="tool-step"><h3>Scripted final answer</h3>${esc(answer)}</div>`);$("#tool-execute").disabled=true;validatedCall=null;};

function curve(host,o){
  const W=o.width||hostWidth(host,550),H=o.height||285,L=50,R=40,T=61,B=(o.bars||(o.series||[]).length>1)?83:55;
  const s=canvas(host,W,H,o.title+(o.estimated?" · estimated":""));
  const x0=o.xmin??Math.min(...o.x),x1=o.xmax??Math.max(...o.x),y0=o.ymin??0,y1=o.ymax||1;
  const xTransform=v=>o.logx?Math.log2(v):v;
  const X=v=>L+(xTransform(v)-xTransform(x0))/(xTransform(x1)-xTransform(x0))*(W-L-R);
  const Y=v=>H-B-(v-y0)/(y1-y0)*(H-T-B);
  text(s,8,20,o.title,{"font-size":15,"font-weight":600});
  text(s,8,41,o.estimated?"ESTIMATED · no benchmark run":W<550?"Exact calculation · same matrix":o.subtitle||"Exact calculation",{"font-size":12,fill:o.estimated?C[1]:"var(--ink-2)"});
  for(let i=0;i<=4;i++){const v=y0+(y1-y0)*i/4,y=Y(v);line(s,L,y,W-R,y,"var(--rule)");text(s,L-7,y+4,fmt(v,o.decimals??1),{"font-size":12,"text-anchor":"end"});}
  line(s,L,H-B,W-R,H-B);
  o.x.forEach((v,i)=>text(s,X(v),H-B+21,o.xlabels?o.xlabels[i]:fmt(v),{"font-size":12,"text-anchor":"middle"}));
  text(s,(L+W-R)/2,H-7,o.xlabel||"Nominal weight compression",{"font-size":12,"text-anchor":"middle"});
  if(o.bars){
    const width=Math.min(44,(W-L-R)/o.x.length*.52);
    o.x.forEach((x,i)=>{let total=0;o.bars.forEach(b=>{const v=b.values[i],y=Y(total+v),h=Y(total)-y;const r=node("rect",{x:X(x)-width/2,y,width,height:h,fill:b.color,opacity:.8});r.append(node("title",{},`${o.xlabels[i]} · ${b.label}: ${fmt(v)} GiB · ESTIMATED`));s.append(r);total+=v;});
      const click=node("rect",{x:X(x)-width/2-3,y:Y(total)-3,width:width+6,height:Y(0)-Y(total)+6,fill:"transparent",stroke:o.selected===i?"var(--ink)":"none","stroke-width":2,tabindex:0,role:"button","aria-label":o.xlabels[i]+" estimated memory breakdown"});
      if(o.onclick){click.addEventListener("click",()=>o.onclick(i));click.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();o.onclick(i);}});}s.append(click);});
  }
  (o.series||[]).forEach(sr=>{
    s.append(node("polyline",{points:o.x.map((x,i)=>`${X(x)},${Y(sr.values[i])}`).join(" "),fill:"none",stroke:sr.color,"stroke-width":2}));
    o.x.forEach((x,i)=>{const p=node("circle",{cx:X(x),cy:Y(sr.values[i]),r:o.selected===i?6:4,fill:sr.color,stroke:"var(--panel)","stroke-width":1.5,tabindex:o.onclick?0:-1,role:o.onclick?"button":"img","aria-label":`${o.xlabels?.[i]||x}: ${fmt(sr.values[i],5)}${o.estimated?" estimated":""}`});
      p.append(node("title",{},`${sr.label||o.title} · ${o.xlabels?.[i]||x}: ${fmt(sr.values[i],6)}${o.estimated?" · ESTIMATED":""}`));
      if(o.onclick){p.addEventListener("click",()=>o.onclick(i));p.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();o.onclick(i);}});}s.append(p);});
  });
  const legend=o.bars||(o.series||[]).length>1&&o.series;
  if(legend)legend.forEach((item,i)=>text(s,8+i*(W-16)/3,H-29,item.label,{"font-size":11,fill:item.color}));
  return s;
}

const V={row:3,col:7,result:null,weights:null};
function drawQuantAxis(){
  const bits=+$("#quant-bits").value,limit=+$("#quant-range").value,x=+$("#quant-x").value,r=quantizeScalar(x,bits,limit);
  const qmax=2**bits-1,before=roundEven(x/r.s)+r.z,clipped=before<0||before>qmax;
  $("#quant-x-label").textContent=fmt(x,2);
  const host=$("#quantization-axis"),W=hostWidth(host),small=W<550,H=246,s=canvas(host,W,H,"The original number, stored integer code and reconstructed value, followed on one shared scale");
  const flow=node("g",{class:"scalar-values"});s.append(flow);
  text(s,8,19,`${bits} bits · ${qmax+1} codes · calibration [${-limit}, ${limit}]`,{"font-size":small?11:14});
  const cols=(W-16)/3;
  [["Original x",x,C[0],"quant-value-x"],["Stored code q",r.q,C[3],"quant-value-q"],["Restored x̂",r.restored,C[1],"quant-value-restored"]].forEach(([label,value,color,id],i)=>{
    const start=8+i*cols,cx=start+(cols-14)/2;
    line(flow,start,35,start+cols-14,35,color);
    text(flow,cx,54,label,{"text-anchor":"middle","font-size":small?12:15});
    text(flow,cx,85,fmt(value,5),{id,"text-anchor":"middle","font-size":small?20:30,fill:color});
    if(i<2)text(flow,start+cols-7,76,"→",{"text-anchor":"middle","font-size":small?16:22,fill:"var(--ink-2)"});
  });
  const max=Math.max(10,Math.abs(r.low),Math.abs(r.high)),left=28,right=W-28,X=v=>left+(v+max)/(2*max)*(right-left);
  line(s,left,164,right,164);
  for(let q=0;q<=qmax;q++){const v=r.s*(q-r.z);line(s,X(v),157,X(v),171,"var(--rule-strong)");}
  s.append(node("circle",{cx:X(x),cy:125,r:6,fill:C[0]}));line(s,X(x),133,X(x),161,C[0],"3 3");
  s.append(node("circle",{cx:X(r.restored),cy:164,r:7,fill:C[1]}));
  text(s,8,191,"low: "+fmt(r.low,2),{"font-size":12});text(s,W-8,191,"high: "+fmt(r.high,2),{"text-anchor":"end","font-size":12});
  line(s,X(x),211,X(r.restored),211,C[1]);
  line(s,X(x),206,X(x),216,C[0]);line(s,X(r.restored),206,X(r.restored),216,C[1]);
  text(s,8,239,`error = ${fmt(r.restored-x,5)} (restored − original)`,{"font-size":small?11:13});
  $("#quant-stats").innerHTML=`<span>scale <i>s</i> = ${fmt(r.s,5)}</span><span>zero point <i>z</i> = ${r.z}</span><span>codes <i>q</i> ∈ [0, ${qmax}]</span>`;
  $("#scalar-lesson").classList.toggle("scalar-clipped",clipped);
  $("#quant-operation").innerHTML=TXT(clipped?"quant-clipping-result":"quant-rounding-result");
  $("#quant-calculation").innerHTML=`<p><strong>Store:</strong> round(${fmt(x/r.s,5)}) + ${r.z} = ${before}; clip to [0, ${qmax}] → <strong>${r.q}</strong>.</p><p><strong>Reconstruct:</strong> ${fmt(r.s,5)} × (${r.q} − ${r.z}) = <strong>${fmt(r.restored,5)}</strong>.</p>`;
}
function cellFmt(v){if(Math.abs(v)<.00001)return "0";return v.toFixed(2).replace(/\.00$/,"").replace(/(\.\d)0$/,"$1").replace(/^(-?)0\./,"$1.");}
function drawMatrix(host,values,groups,title){
  const W=hostWidth(host,440),L=25,T=30,cw=(W-L-7)/8,rh=43,s=canvas(host,W,T+4*rh+32,title);
  const max=Math.max(...V.weights.flat().map(Math.abs),...values.flat().map(Math.abs));
  for(let r=0;r<4;r++){text(s,2,T+r*rh+26,"y"+r,{"font-size":12});for(let c=0;c<8;c++){
    const v=values[r][c],x=L+c*cw,y=T+r*rh,color=v<0?C[3]:C[0],alpha=10+75*Math.abs(v)/max;
    const g=groups?.[r]?.[c]??0,n=node("g",{tabindex:0,role:"button","aria-label":`weight row ${r}, column ${c}: ${v}`});
    n.append(node("rect",{x:x+1,y:y+1,width:cw-3,height:rh-3,fill:`color-mix(in srgb, ${color} ${alpha}%, var(--panel))`,stroke:r===V.row&&c===V.col?"var(--ink)":C[g%4],"stroke-width":r===V.row&&c===V.col?2.5:1}));
    const t=node("text",{x:x+cw/2,y:y+27,"text-anchor":"middle","font-size":13});t.textContent=cellFmt(v);n.append(t);
    n.addEventListener("click",()=>{V.row=r;V.col=c;drawQuantMatrix();});n.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();V.row=r;V.col=c;drawQuantMatrix();}});s.append(n);
  }}
  for(let c=0;c<8;c++)text(s,L+(c+.5)*cw,17,"x"+c,{"text-anchor":"middle","font-size":12});
  text(s,L,T+4*rh+21,"Same color scale for both matrices",{"font-size":12});
}
function drawQuantMatrix(){
  const weights=clone(D.quantization.weights);weights[3][7]=+$("#quant-outlier").value;V.weights=weights;
  const bits=+$("#matrix-bits").value,grouping=$("#quant-group").value,clipLimit=$("#quant-clip").checked?1:null;
  const result=quantizeMatrix(weights,bits,grouping,4,clipLimit);V.result=result;
  drawMatrix($("#quant-original"),weights,result.groups,"Original weights");drawMatrix($("#quantization-matrix"),result.restored,result.groups,"Reconstructed weights");
  const r=V.row,c=V.col,g=result.groups[r][c];
  $("#quant-cell").textContent=`W[${r}, ${c}] = ${fmt(weights[r][c],4)} → code ${result.codes[r][c]} → ${fmt(result.restored[r][c],5)}. Group ${g}: scale ${fmt(result.scales[g],6)}, zero point ${result.zeros[g]}. Error ${fmt(result.restored[r][c]-weights[r][c],5)}.`;
  $("#quant-matrix-stats").innerHTML=metric(fmt(result.mse,6),"weight mean squared error")+metric(result.clipped,"codes clipped after rounding")+metric(result.packed_bytes+" + "+result.metadata_bytes+" B","packed codes + scale / zero metadata")+metric(fmt(weights.length*weights[0].length*2/(result.packed_bytes+result.metadata_bytes),2)+"×","FP16 bytes / quantized storage");
  const original=multiply(weights,D.quantization.input),out=multiply(result.restored,D.quantization.input);
  $("#quant-output").innerHTML=`<div class="small-note">Fixed input x = [${D.quantization.input.map(v=>fmt(v)).join(", ")}]</div><table><thead><tr><th>Output</th><th>W × x</th><th>Ŵ × x</th><th>Error</th></tr></thead><tbody>${out.map((v,i)=>`<tr><td>y${i}</td><td>${fmt(original[i],4)}</td><td>${fmt(v,4)}</td><td>${fmt(v-original[i],4)}</td></tr>`).join("")}</tbody></table>`;
  $("#quant-groups").textContent=result.scales.map((s,i)=>`group ${i}: scale=${s.toPrecision(7)}, zero=${result.zeros[i]}`).join("\n");
  const xs=[8,4,3,2],series=["tensor","channel","group"].map((name,i)=>({label:name,color:C[i],values:xs.map(b=>quantizeMatrix(weights,b,name,4,clipLimit).mse)}));
  const ymax=Math.max(...series.flatMap(s=>s.values))*1.15||1;
  curve($("#quant-error-chart"),{title:"Weight MSE versus bit width",subtitle:"Exact for this matrix · blue tensor / orange channel / green groups",x:xs,xmin:8,xmax:2,xlabels:xs.map(String),xlabel:"Bits per weight · same original matrix",ymax,decimals:4,series});
  if(D.code?.quantization){$("#quant-code").innerHTML=D.code.quantization.split("\n").map(l=>`<span class="ln"${l.includes("np.rint(values")?' data-f="round"':l.includes("recovered =")?' data-f="restore"':""}>${esc(l)}</span>`).join("");}
  linkFormula();
}
function linkFormula(){
  const all=$$("[data-f]");all.forEach(n=>{if(n.dataset.linked)return;n.dataset.linked="1";n.addEventListener("pointerenter",()=>all.forEach(m=>m.classList.toggle("hi",m.dataset.f===n.dataset.f)));n.addEventListener("pointerleave",()=>all.forEach(m=>m.classList.remove("hi")));});
}
$("#quant-bits").onchange=drawQuantAxis;$("#matrix-bits").onchange=drawQuantMatrix;$("#quant-range").onchange=$("#quant-x").oninput=drawQuantAxis;
$("#quant-group").onchange=$("#quant-clip").onchange=drawQuantMatrix;$("#quant-outlier").oninput=drawQuantMatrix;

const P={selected:0,revealed:false};
const occupied=r=>r.weights_gib+r.kv_gib+r.runtime_gib;
function tradeOptions(metricName){
  const rows=D.estimated_runs.runs,x=rows.map(r=>r.compression),xlabels=rows.map(r=>`${r.label} · ${r.compression}×`),base={x,xlabels,logx:true,estimated:true,selected:P.selected,onclick:i=>{P.selected=i;drawTradeoffs();}};
  if(metricName==="quality")return {...base,title:"Quality · exact match %",ymax:100,series:[{color:C[0],values:rows.map(r=>r.quality_pct)}]};
  if(metricName==="speed")return {...base,title:"Speed · output tokens/s",ymax:Math.ceil(Math.max(...rows.map(r=>r.tokens_per_second))/10)*10,series:[{color:C[1],values:rows.map(r=>r.tokens_per_second)}]};
  return {...base,title:"Occupied GPU memory · GiB",ymax:16,bars:[{label:"weights",color:C[0],values:rows.map(r=>r.weights_gib)},{label:"KV-cache",color:C[2],values:rows.map(r=>r.kv_gib)},{label:"runtime",color:C[1],values:rows.map(r=>r.runtime_gib)}]};
}
function drawTradeoffs(){
  const rows=D.estimated_runs.runs;
  $("#trade-conditions").textContent=D.estimated_runs.conditions+" Quality: "+D.estimated_runs.quality_definition;
  for(const [metricName,id]of [["quality","#trade-quality-chart"],["speed","#trade-speed-chart"],["memory","#trade-memory-chart"]])curve($(id),tradeOptions(metricName));
  const budget=+$("#trade-memory").value,minimum=+$("#trade-quality").value,choice=$("#trade-choice").value;
  const suitable=rows.filter(r=>occupied(r)<=budget&&r.quality_pct>=minimum),chosen=rows.find(r=>r.label===choice);
  $("#trade-verdict").textContent=`ESTIMATED scenario: ${suitable.length?suitable.map(r=>r.label).join(", ")+" meets both limits":"no available row meets both limits"}. ${chosen?`Your ${choice} choice ${suitable.includes(chosen)?"fits":"does not fit"} these estimated constraints.`:"Choose a configuration to compare it with the limits."}`;
  $("#trade-table").innerHTML=`<table><caption class="small-note">ESTIMATED · all rows share the stated hypothetical workload</caption><thead><tr><th>Format</th><th>Quality · %</th><th>Output tok/s</th><th>Occupied GiB</th></tr></thead><tbody>${rows.map((r,i)=>`<tr class="${P.selected===i?"selected":""}"><td><button data-row="${i}">${r.label}</button></td><td>${fmt(r.quality_pct,1)}</td><td>${fmt(r.tokens_per_second,1)}</td><td>${fmt(occupied(r),2)}</td></tr>`).join("")}</tbody></table>`;
  const r=rows[P.selected];$("#trade-selected").innerHTML=metric(r.label,"selected estimate")+metric(fmt(r.weights_gib)+" GiB","weights · estimated")+metric(fmt(r.kv_gib)+" GiB","FP16 KV-cache · estimated")+metric(fmt(r.runtime_gib)+" GiB","runtime expenses · estimated");
  const host=$("#quantization-tradeoffs"),s=canvas(host,1050,285,"ESTIMATED quality, speed and occupied GPU memory versus nominal weight compression");
  ["quality","speed","memory"].forEach((m,i)=>{const holder=document.createElement("div"),part=curve(holder,{...tradeOptions(m),width:350,height:285,onclick:null});const g=node("g",{transform:`translate(${i*350} 0)`});[...part.children].forEach(n=>g.append(n.cloneNode(true)));s.append(g);});
}
$("#trade-reveal").onclick=()=>{P.revealed=true;$("#trade-results").hidden=false;drawTradeoffs();};
for(const id of ["#trade-memory","#trade-quality","#trade-choice"])$(id).onchange=drawTradeoffs;
$("#trade-table").onclick=e=>{const b=e.target.closest("[data-row]");if(b){P.selected=+b.dataset.row;drawTradeoffs();}};

function drawRequestScene(){
  const host=$("#request-figure"),W=hostWidth(host),small=W<580,frame=Q.run.frames[Q.tick]||{work:[],waiting:[]};
  const s=canvas(host,W,small?255:215,"Current request queue, two active slots and one loaded model");
  const users=[...new Set(Q.requests.filter(r=>r.arrival<=Q.tick).map(r=>r.user))];
  if(small){
    users.forEach((u,i)=>rect(s,8+i*(W-16)/users.length,8,(W-24)/users.length,30,u,C[i%4]));
    rect(s,8,52,W-16,155,null);text(s,20,75,"Waiting");
    frame.waiting.slice(0,5).forEach((id,i)=>rect(s,20+i*52,86,46,26,id,C[3]));
    if(!frame.waiting.length)text(s,20,104,"empty",{"font-size":13});
    text(s,20,137,"Active · two slots");
    for(let i=0;i<2;i++){const r=frame.work[i];rect(s,20+i*(W-48)/2,150,(W-56)/2,36,r?r.id:"free",r?(r.phase==="prefill"?C[0]:C[1]):"var(--rule-strong)");}
    text(s,8,237,"One model · separate K/V per request",{"font-size":12});
  }else{
    users.forEach((u,i)=>rect(s,8,18+i*44,105,34,u,C[i%4]));
    const sx=140,sw=W-355;rect(s,sx,8,sw,189,null);text(s,sx+12,33,"Waiting");
    frame.waiting.forEach((id,i)=>rect(s,sx+12+i*52,45,46,27,id,C[3]));
    if(!frame.waiting.length)text(s,sx+12,64,"empty",{"font-size":13});
    text(s,sx+12,105,"Active · two slots");
    for(let i=0;i<2;i++){const r=frame.work[i];rect(s,sx+12+i*(sw-24)/2,119,(sw-32)/2,42,r?r.id:"free",r?(r.phase==="prefill"?C[0]:C[1]):"var(--rule-strong)");}
    line(s,118,92,sx-5,92,C[0]);line(s,sx+sw+4,92,W-200,92,C[0]);
    rect(s,W-195,8,187,110,null,C[2]);text(s,W-182,33,"Model weights");
    for(let r=0;r<3;r++)for(let c=0;c<7;c++)s.append(node("rect",{x:W-181+c*20,y:45+r*15,width:15,height:10,fill:C[(r+c)%4],opacity:.5}));
    text(s,W-181,105,"one loaded copy",{"font-size":12});
    text(s,W-193,144,"Per-request K/V",{"font-size":13});frame.work.forEach((r,i)=>rect(s,W-193,154+i*22,177,19,r.id,C[i]));
  }
}

const WALKS={},WALK_ORDER=[];
function createWalk(key,steps){
  const panel=$(`#walk-${key}`),body=panel.querySelector(".panel-body"),parts=new Map();
  const header=document.createElement("div");header.className="walk-header";header.innerHTML='<div class="walk-progress"></div><div class="walk-caption" aria-live="polite"></div>';
  panel.querySelector(".panel-head").after(header);
  const footer=document.createElement("div");footer.className="walk-footer";footer.innerHTML='<button class="walk-back">Back</button><button class="walk-next primary">Next</button>';
  body.after(footer);
  const advanced=document.createElement("details");advanced.className="walk-advanced";advanced.innerHTML='<summary>Explore freely</summary><div class="walk-free-note">Manual controls and details. Close this panel to return to the guided step.</div><div class="walk-free-body"></div>';
  footer.after(advanced);const free=advanced.querySelector(".walk-free-body");
  const note=panel.querySelector(":scope > .panel-note");if(note)free.append(note);
  const walk={key,panel,body,steps,parts,advanced,index:0,onExplore:null,
    part(name,nodes){nodes=nodes.filter(Boolean);if(!nodes.length)return;const wrap=document.createElement("div");wrap.dataset.walkPart=name;nodes[0].before(wrap);nodes.forEach(n=>wrap.append(n));parts.set(name,wrap);return wrap;},
    free(...nodes){nodes.filter(Boolean).forEach(n=>free.append(n));},
    refresh(){const step=steps[this.index];header.querySelector(".walk-progress").textContent=`Step ${this.index+1} of ${steps.length}`;header.querySelector(".walk-caption").innerHTML=TXT(`walk-${key}-${this.index}`);footer.querySelector(".walk-back").disabled=this.index===0;const b=footer.querySelector(".walk-next");b.disabled=!!step.guard&&!step.guard();b.textContent=b.disabled?"Choose a format above":step.next||(this.index===steps.length-1?"Next walkthrough":"Next");},
    go(index,scroll=false){
      this.index=Math.max(0,Math.min(steps.length-1,index));panel.classList.remove("exploring");advanced.open=false;footer.hidden=false;panel.dataset.walkIndex=this.index;
      const step=steps[this.index];parts.forEach((n,name)=>n.hidden=!step.show.includes(name));panel.classList.add("walk-ready");
      step.apply();this.refresh();
      panel.querySelectorAll('svg [tabindex="0"], .config-line').forEach(n=>n.setAttribute("tabindex","-1"));
      if(scroll)panel.scrollIntoView({block:"start",behavior:"smooth"});
    }};
  footer.querySelector(".walk-back").onclick=()=>walk.go(walk.index-1,true);
  footer.querySelector(".walk-next").onclick=()=>{if(walk.index<steps.length-1)walk.go(walk.index+1,true);else{if(key==="requests"){$("#template-anatomy").scrollIntoView({block:"start",behavior:"smooth"});return;}const next=WALK_ORDER[WALK_ORDER.indexOf(key)+1];if(next)WALKS[next].go(0,true);else $("#end").scrollIntoView({block:"start",behavior:"smooth"});}};
  advanced.addEventListener("toggle",()=>{if(advanced.open){panel.classList.add("exploring");parts.forEach(n=>n.hidden=false);footer.hidden=true;header.querySelector(".walk-progress").textContent="Free exploration";if(walk.onExplore)walk.onExplore(true);redrawAll();}else if(panel.classList.contains("exploring")){if(walk.onExplore)walk.onExplore(false);walk.go(walk.index);}});
  panel.addEventListener("change",()=>{if(!advanced.open)walk.refresh();});
  WALKS[key]=walk;WALK_ORDER.push(key);return walk;
}
const setValue=(id,value)=>{$(id).value=String(value);};
const scene=(show,apply,next,guard)=>({show,apply,next,guard});

function installWalkthroughs(){
  const q=createWalk("requests",[
    scene(["setup"],()=>requestPreset(0,0,null),"Send Alex's request"),
    scene(["overview"],()=>requestPreset(1,0,"A1"),"Add Bo's request"),
    scene(["overview"],()=>requestPreset(2,0,"B1"),"Send Chris's request"),
    scene(["overview"],()=>requestPreset(6,1,"C1"),"Finish Bo's short answer"),
    scene(["overview"],()=>requestPreset(6,3,"C1"),"Receive Alex's first pieces"),
    scene(["overview","stream"],()=>requestPreset(6,6,"A1"),"Finish the remaining answers"),
    scene(["overview","stream"],()=>requestPreset(6,100,"A1"),"Inspect the chat template")
  ]);
  const qb=q.body,wire=$("#request-wire").parentElement,stream=$("#request-stream").parentElement,pair=wire.parentElement;
  q.free(qb.querySelector(".controls"),$("#q-play").parentElement,$("#q-cards"),wire);qb.append(stream);pair.remove();
  const prompt=document.createElement("div");prompt.id="request-prompt";prompt.className="walk-example";$("#request-figure").before(prompt);
  q.part("setup",[$("#request-setup")]);q.part("overview",[prompt,$("#request-figure"),$("#q-stats")]);q.part("stream",[stream]);
  q.onExplore=open=>{Q.guided=!open;};q.go(0);
  function requestPreset(count,tick,selected){stopQueue();Q.guided=true;Q.requests=clone(D.requests.slice(0,count));setValue("#q-capacity",2);setValue("#q-spacing",1);Q.selected=selected;rebuildRequests();Q.tick=Math.min(tick,Q.run.steps);drawRequests();}

  const b=createWalk("batching",[
    scene(["timeline"],()=>batchPreset("sequential"),"Use a static batch"),
    scene(["timeline"],()=>batchPreset("static"),"Admit requests continuously"),
    scene(["timeline","mixed"],()=>batchPreset("continuous"),"Compare all three policies"),
    scene(["comparison"],()=>batchPreset("continuous"))
  ]);
  b.free($("#batch-modes"),$("#batch-capacity").parentElement,b.body.querySelector(".bet"),$("#batch-time").parentElement,$("#batch-active"));
  b.part("timeline",[$("#batch-timeline"),$("#batch-stats")]);b.part("comparison",[$("#batch-comparison")]);b.part("mixed",[$("#batch-mixed-explanation")]);b.go(0);
  function batchPreset(mode){B.mode=mode;B.tick=3;B.revealed=true;setValue("#batch-capacity",3);$("#batch-results").hidden=false;$$("#batch-modes button").forEach(n=>n.classList.toggle("on",n.dataset.mode===mode));drawBatching();}

  const cacheSequences=[["a1"],["a1","a1"],["a1","a1","b1"],["a1","a1","b1","aedit"],["a1","a1","b1","aedit","system"],["a1"],["a1","a1"],["a1","a1","a1"]];
  const k=createWalk("cache",cacheSequences.map((sequence,i)=>scene(["question","lookup",...(i>=5?["replicas"]:[])],()=>{
    setValue("#cache-capacity",20);setValue("#cache-replicas",i>=5?2:1);setValue("#cache-routing",i>=5?"roundrobin":"sticky");resetCache();
    sequence.forEach(key=>{setValue("#cache-case",key);previewCache();sendCache();});
    const current=D.cache.cases[sequence[sequence.length-1]];
    $("#cache-guide-history").textContent=current.label+": "+current.messages.filter(m=>m.role==="user").map(m=>m.content).join(" / ");
    $("#cache-feedback").textContent=`Replica ${K.currentReplica+1}: ${K.last.hits} full blocks reused; ${K.last.new} full blocks computed.`;
  },["Repeat Alex's conversation","Send Bo's conversation","Change Alex's earlier question","Change the system instruction","Start two server replicas","Route the repeat to replica 2","Return to replica 1"][i])));
  k.free(...[...k.body.children].filter(n=>n.classList.contains("controls")),$("#cache-messages"),k.body.querySelector("details"),k.body.querySelector(".bet"),$("#cache-memory"),$("#cache-log"));
  const cacheQuestion=document.createElement("div");cacheQuestion.id="cache-guide-history";cacheQuestion.className="walk-example";k.body.prepend(cacheQuestion);
  k.part("question",[cacheQuestion]);k.part("replicas",[$("#cache-replica-map")]);k.part("lookup",[k.body.querySelector(".legend"),$("#prefix-cache"),$("#cache-feedback"),$("#cache-stats")]);k.go(0);

  const configSteps=[
    ["architecture","hidden_size",1024],
    ["architecture","num_key_value_heads",1024],
    ["server","max_model_len",1024],
    ["server","max_model_len",4096],
    ["server","max_model_len",3072],
    ["ollama","num_ctx",3072]
  ];
  const f=createWalk("configuration",configSteps.map(([file,field,input],i)=>scene(["inspector"],()=>{
    F.file=file;F.selected=field;F.guideIndex=i;F.exploring=false;
    setValue("#config-context",4096);setValue("#config-output",128);setValue("#config-active",4);setValue("#config-input",input);$("#config-model-detail").open=false;drawConfiguration();
  },["Inspect the KV heads","Read the runtime limit","Fill the context with input","Leave room for the answer","Read an Ollama recipe"][i])));
  const inspector=f.part("inspector",[$("#config-inspector")]);
  const configGo=f.go;
  function mountConfigInspector(explore){
    F.exploring=explore;
    (explore?f.advanced.querySelector(".walk-free-body"):f.body).prepend(inspector);
  }
  f.go=function(...args){mountConfigInspector(false);return configGo.apply(this,args);};
  f.onExplore=open=>{mountConfigInspector(open);drawConfiguration();requestAnimationFrame(()=>{(open?f.advanced:f.panel).scrollIntoView({block:"start",behavior:"instant"});});};
  f.go(0);

  const toolStages=[
    scene(["question","raw"],()=>toolPreset("text"),"Use JSON fields"),
    scene(["question","raw","result"],()=>{toolPreset("json");$("#tool-parse").click();},"Propose a tool call"),
    scene(["question","raw"],()=>toolPreset("tool"),"Validate the tool call"),
    scene(["result"],()=>{toolPreset("tool");$("#tool-parse").click();},"Execute in the application"),
    scene(["result"],()=>{toolPreset("tool");$("#tool-parse").click();$("#tool-execute").click();},"Look up an unknown order"),
    scene(["result"],()=>{toolPreset("tool","00000");$("#tool-parse").click();$("#tool-execute").click();})
  ];
  const tools=createWalk("tools",toolStages);tools.free(tools.body.querySelector(".controls"),$("#tool-parse").parentElement,tools.body.querySelector("details"));tools.part("question",[$("#tool-user")]);tools.part("raw",[$('label[for="tool-raw"]'),$("#tool-raw")]);tools.part("result",[$("#tool-feedback"),$("#tool-steps")]);tools.onExplore=open=>{$("#tool-raw").readOnly=!open;};tools.go(0);
  function toolPreset(mode,id="12345"){setValue("#tool-mode",mode);setValue("#tool-order",id);resetTool();$("#tool-raw").readOnly=true;}

  const scalarPresets=[[8,.33],[4,.33],[4,9.6]];
  const scalar=createWalk("scalar",scalarPresets.map(([bits,x],i)=>scene(["lesson"],()=>{setValue("#quant-bits",bits);setValue("#quant-range",8);setValue("#quant-x",x);drawQuantAxis();},["Reduce to 4 bits","Move the value outside the range","Inspect a matrix of weights"][i])));
  scalar.free(scalar.body.querySelector(".controls"),$("#quant-x").parentElement);scalar.part("lesson",[$("#scalar-lesson")]);scalar.go(0);

  const matrixPresets=[["tensor",1],["tensor",8],["channel",8],["group",8],["group",8],["group",8]];
  const matrix=createWalk("matrix",matrixPresets.map(([group,outlier],i)=>scene(i===4?["output"]:i===5?["error"]:["matrices","numbers"],()=>{setValue("#matrix-bits",4);setValue("#quant-group",group);setValue("#quant-outlier",outlier);$("#quant-clip").checked=false;V.row=3;V.col=7;drawQuantMatrix();},["Add a large outlier","Use per-channel scales","Use groups of four","Compare the layer outputs","Compare bit widths"][i])));
  matrix.free(matrix.body.querySelector(".controls"),matrix.body.querySelector("details"));matrix.part("matrices",[matrix.body.querySelector(".pair")]);matrix.part("numbers",[$("#quant-cell"),$("#quant-matrix-stats")]);matrix.part("output",[$("#quant-output")]);matrix.part("error",[$("#quant-error-chart")]);const colorNote=matrix.body.querySelector(":scope > .small-note");if(colorNote)matrix.free(colorNote);matrix.go(0);

  const trade=createWalk("tradeoffs",[
    scene(["choice"],()=>{setValue("#trade-memory",12);setValue("#trade-quality",85);drawTradeoffs();},"Reveal the estimated curves",()=>!!$("#trade-choice").value),
    scene(["quality","verdict"],()=>tradePreset(12),"Inspect generation speed"),
    scene(["speed"],()=>tradePreset(12),"Inspect occupied memory"),
    scene(["memory"],()=>tradePreset(12),"Reduce the budget to 8 GiB"),
    scene(["table","verdict"],()=>{setValue("#trade-memory",8);setValue("#trade-quality",85);$("#trade-results").hidden=false;drawTradeoffs();})
  ]);
  const choice=$("#trade-choice").parentElement;trade.body.prepend(choice);trade.free(trade.body.querySelector(".bet"),$("#trade-conditions"));trade.part("choice",[choice]);
  for(const name of ["quality","speed","memory"])trade.part(name,[$(`#trade-${name}-chart`)]);
  trade.part("verdict",[$("#trade-verdict")]);trade.part("table",[$("#trade-table"),$("#trade-selected")]);trade.go(0);
  $("#trade-choice").addEventListener("change",()=>trade.refresh());
  function tradePreset(budget){setValue("#trade-memory",budget);setValue("#trade-quality",85);P.selected=Math.max(0,D.estimated_runs.runs.findIndex(r=>r.label===$("#trade-choice").value));$("#trade-results").hidden=false;drawTradeoffs();}
  $("#nav").addEventListener("click",e=>{const a=e.target.closest("a[data-id]");if(!a)return;const panel=$("#"+a.dataset.id)?.querySelector(".walkthrough");if(panel){e.preventDefault();panel.scrollIntoView({block:"start",behavior:"smooth"});}});
  WALK_ORDER.forEach(key=>WALKS[key].panel.classList.add("walkthrough"));
  window.WALKS=WALKS;
}

let INITIALIZED=false;
function redrawAll(){if(!INITIALIZED)return;drawRequests();drawTemplateParts();drawBatching();drawCache();drawConfiguration();drawQuantAxis();drawQuantMatrix();drawTradeoffs();}
const CHECKS=[];
function equivalent(a,b,tolerance=1e-9){
  if(typeof a==="number"&&typeof b==="number")return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=tolerance;
  if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>equivalent(v,b[i],tolerance));
  if(a&&b&&typeof a==="object"&&typeof b==="object"){const keys=Object.keys(a).sort(),other=Object.keys(b).sort();return JSON.stringify(keys)===JSON.stringify(other)&&keys.every(k=>equivalent(a[k],b[k],tolerance));}
  return a===b;
}
function runReferenceChecks(){
  const record=(id,ok)=>CHECKS.push({id,ok});
  D.references.templates.forEach(r=>record(`Jinja ${r.family}/${r.case}/${r.variant}`,renderJinja(D.templates[r.family].teaching,r.family,D.conversations[r.case].messages,r.variant!=="off",r.variant==="thinking")===r.text));
  record("anatomy source",anatomyLines.map(line=>line.map(([,value])=>value).join("")).join("\n")===D.templates.qwen3.teaching);
  record("anatomy rendered history",$("#jinja-output").textContent===D.templates.qwen3.rendered.history.on);
  D.template_branch.cases.forEach(c=>{let output,error;try{output=renderBranch({role:c.role,content:c.content});}catch(e){error=e.message;}record("role branch "+c.role,c.error?error===c.error:output===c.output);});
  D.references.schedule.forEach(r=>record(`schedule ${r.mode}/${r.capacity}/${r.spacing}`,equivalent(scheduleRequests(D.requests.map(q=>({...q,arrival:q.arrival*r.spacing})),r.mode,r.capacity),r.result)));
  D.references.quantization.forEach((r,i)=>{const got=quantizeMatrix(r.weights||D.quantization.weights,r.bits,r.granularity,4,r.clip_limit);if(r.result.output)got.output=multiply(got.restored,D.quantization.input);record(`quantization ${i}`,equivalent(got,r.result));});
  D.references.cache.forEach((r,i)=>{let blocks=[];const results=r.sequence.map(key=>{const got=cacheRequest(blocks,D.cache.cases[key].tokens,r.capacity,16);blocks=got.blocks;return got;});record(`cache ${i}`,equivalent(results,r.results));});
  (D.references.axis||[]).forEach((r,i)=>record(`scalar ${i}`,equivalent(quantizeScalar(r.x,r.bits,r.limit),r.result)));
  record("valid tool call",validateTool('{"name":"get_order_status","arguments":{"order_id":"12345"}}',"tool").ok);
  record("invalid tool function",!validateTool('{"name":"unknown","arguments":{"order_id":"12345"}}',"tool").ok);
  record("invalid argument type",!validateTool('{"name":"get_order_status","arguments":{"order_id":12345}}',"tool").ok);
  record("JSON is separate from truth",validateTool('{"order_id":"00000","intent":"track_order"}',"json").ok&&!ORDERS["00000"]);
  document.documentElement.dataset.referenceChecks=CHECKS.every(c=>c.ok)?"passed":"failed";
  return CHECKS;
}
const APP={F,configLines,CONFIG_FIELDS,J,highlightJinja,drawCurrentTemplates,drawBranches,renderBranch,anatomyLines,scheduleRequests,cacheRequest,quantizeMatrix,quantizeScalar,renderJinja,validateTool,equivalent,runReferenceChecks,Q,T,B,K,V,P};
window.APP=APP;window.redrawAll=redrawAll;
performance.mark("week10-start");
rebuildRequests();performance.mark("week10-requests");
try{$("#design-answer").value=localStorage.getItem("week10-design")||"";$("#design-answer").oninput=e=>localStorage.setItem("week10-design",e.target.value);}catch(_){}
const INITIALIZERS=[drawJinjaAnatomy,drawCurrentTemplates,drawBranches,()=>{drawTemplates(true);$("#t-exercise").click();},previewCache,resetTool,drawConfiguration,drawQuantAxis,drawQuantMatrix,drawTradeoffs,drawBatching,drawCache];
function initializeNext(){
  const next=INITIALIZERS.shift();
  if(next){next();requestAnimationFrame(()=>setTimeout(initializeNext,0));}
  else {installWalkthroughs();INITIALIZED=true;setTimeout(()=>{runReferenceChecks();window.READY=true;performance.mark("week10-ready");},0);}
}
requestAnimationFrame(()=>setTimeout(initializeNext,0));
