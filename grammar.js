/**
 * @file Green
 * @author William Tetlie <william.tetlie@gmail.com>
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const identifierString = /[_a-zA-Z][_a-zA-Z0-9]*/;

export default grammar({
  name: "basil",

  conflicts: $ => [
    [$.expression_no_construct, $.indexing],
    [$.path, $.expression_no_construct],
    [$.identifier, $.enum_value_identifier],
    [$.expression_no_construct, $.function_call]
  ],

  rules: {
    source_file: $ => repeat($.definition),
    
    definition: $ => choice(
      $.package_definition,
      $.mod_definition,
      $.extern_definition,
      $.use_definition,
      $.function_definition,
      $.memory_definition,
      $.struct_definition,
      $.enum_definition,
      $.impl_definition,
      $.comment
    ),

    package_definition: $ => seq(
      "package",
      $.identifier,
      ";"
    ),

    mod_definition: $ => seq(
      optional($.attribute),
      "mod",
      $.identifier,
      optional(seq(
        ":",
        $.type,
      )),
      optional(seq(
        "=",
        $.identifier
      )),
      ";"
    ),

    use_definition: $ => seq(
      "use",
      $.path,
      ";"
    ),

    attribute: $ => seq(
      $.at_sign,
      choice(
        "os"
      ),
      "(",
      $.identifier,
      ")"
    ),

    impl_definition: $ => seq(
      "impl",
      $.type,
      "{",
      repeat($.function_definition),
      "}"
    ),

    extern_definition: $ => seq(
      "extern",
      $.identifier,
      ";"
    ),

    memory_definition: $ => seq(
      "memory",
      $.identifier,
      ":",
      $.type,
      ";"
    ),

    struct_definition: $ => seq(
      "struct",
      $.identifier,
      "{",
      repeat($.struct_field),
      "}"
    ),

    struct_field: $ => seq($.identifier, ":", $.type, optional(",")),

    enum_definition: $ => seq(
      "enum",
      $.identifier,
      "{",
      repeat($.enum_variant),
      "}"
    ),

    enum_variant: $ => seq(
      $.identifier,
      optional(seq(
        "=",
        $.number,
      )),
      optional(",")
    ),

    function_definition: $ => seq(
      "fn",
      $.identifier,
      $.parameter_list,
      optional($.return_type),
      choice(
        $.block,
        ";"
      )
    ),

    return_type: $ => seq(
      "->",
      $.type,
    ),

    parameter_list: $ => seq(
      "(",
      repeat(
        seq(
          $.identifier,
          ":",
          $.type,
          optional(",")
        )
      ),
      ")"
    ),

    block: $ => seq(
      "{",
      repeat($.statement),
      "}"
    ),

    statement: $ => choice(
      $.assignment,
      $.while,
      $.if,
      $.return,
      $.comment,
      seq($.expression, ";"),
    ),

    assignment: $ => seq(
      $.expression,
      choice(
        seq(":", $.type, "="),
        ":=",
        "="
      ),
      $.expression,
      ";"
    ),

    deref: $ => seq(
      "*",
      $.identifier
    ),

    while: $ => seq(
      "while",
      $.expression_no_construct,
      "{",
      repeat($.statement),
      "}"
    ),

    if: $ => seq(
      choice("if", "else if", "else"),
      optional($.expression_no_construct),
      "{",
      repeat($.statement),
      "}"
    ),

    return: $ => seq(
      "return",
      $.expression,
      ";"
    ),

    comment: $ => seq(
      "//",
      token.immediate(prec(1, /.*/))
    ),

    expression_no_construct: $ => choice(
      $.number,
      $.char_literal,
      $.string_literal,
      $.indexing,
      $.member_access,
      seq(optional("&"), $.identifier),
      $.binary_expression,
      $.function_call,
      $.cast,
      $.boolean,
      $.enum_value,
      seq("(", $.expression, ")"),
    ),

    enum_value: $ => seq(
      $.path,
      "::",
      $.enum_value_identifier,
    ),

    enum_value_identifier: $ => identifierString,

    expression: $ => choice(
      $.expression_no_construct,
      $.construct,
    ),

    construct: $ => seq(
      choice(
        seq("[", $.type, "]"),
        $.type,
      ),
      "{",
      repeat(seq(
        $.identifier,
        ":",
        $.expression,
        optional(",")
      )),
      "}",
    ),

    member_access: $ => seq(
      $.expression,
      ".",
      $.identifier
    ),

    indexing: $ => seq(
      choice(
        $.identifier,
        $.member_access,
        $.function_call
      ),
      "[",
      $.expression,
      "]"
    ),

    binary_expression: $ => choice(
      prec.left(6, seq(choice("!", "-"), $.expression)),
      prec.left(5, seq($.expression, choice("*", "/"), $.expression)),
      prec.left(4, seq($.expression, choice("+", "-"), $.expression)),
      prec.left(3, seq($.expression, choice("<", "<=", ">", ">=", "==", "!="), $.expression)),
      prec.left(2, seq($.expression, "&&", $.expression)),
      prec.left(1, seq($.expression, "||", $.expression)),
    ),

    function_call: $ => seq(
      choice(
        $.path,
        $.member_access,
      ),
      $.call_argument_list,
    ),

    call_argument_list: $ => seq(
      "(",
      repeat(
        seq(
          $.expression,
          optional(",")
        )
      ),
      ")"
    ),

    cast: $ => seq(
      $.expression,
      "as",
      $.type,
    ),

    path: $ => choice(
      $.identifier,
      $.scoped_identifier,
    ),

    identifier: $ => identifierString,

    scoped_identifier: $ => seq(
      $.path,
      "::",
      $.identifier
    ),

    type: $ => seq(
      optional("*"),
      $.path,
    ),

    boolean: $ => choice(
      "true",
      "false"
    ),

    number: $ => choice(
      $.num_const,
      seq($.num_const, alias(choice(token.immediate("u64"), token.immediate("i64")), $.num_type_specifier)),
    ),

    num_const: $ => /\d+/,

    char_literal: $ => seq(
      "'",
      choice(
        seq("\\", /[a-zA-Z0-9]/),
        /[^\\']/
      ),
      "'"
    ),

    string_literal: $ => seq(
      '"',
      repeat(
        choice(
          seq("\\", /[a-zA-Z0-9]/),
          /[^\\"]/
        ),
      ),
      '"'
    ),

    at_sign: $ => '@',
  }
});
