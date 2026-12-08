// @flow
/* eslint-disable quotes */
"use strict";

// Prettier wants commas as delimiters, but "ft-flow/object-type-delimiter"
// wants semicolons.
type Foo = { a: Foo, b: Bar };
