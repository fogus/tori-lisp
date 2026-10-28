QUnit.test( "read forms", function(assert) {
  assert.deepEqual(lisp.read("25"), 25, "int number");
  assert.deepEqual(lisp.read("0.5"), 0.5, "decimal number");
  assert.deepEqual(lisp.read("\"foo\""), 'foo', "string");
  assert.deepEqual(lisp.read("a"), "'a", "symbols");
  assert.deepEqual(lisp.read("()"), [], "empty array");
  assert.deepEqual(lisp.read("[]"), ["'vector"], "empty vector literal");
  assert.deepEqual(lisp.read("(a)"), ["'a"], "array");
  assert.deepEqual(lisp.read("[a]"), ["'vector", "'a"], "vector literal");
  assert.deepEqual(lisp.read("(+ 1 2)"), ["'+", 1, 2], "array");
  assert.deepEqual(lisp.read("(λ (a b) (+ a b))"), ["'λ", ["'a", "'b"], ["'+", "'a", "'b"]], "lambda");
  assert.deepEqual(lisp.read("{a b | (+ a b)}"), ["'λ", ["'a", "'b"], ["'+", "'a", "'b"]], "function literal form");  
  assert.deepEqual(lisp.read("'a"), ["'quote", "'a"], "quoted symbol");
  assert.deepEqual(lisp.read("'(a)"), ["'quote", ["'a"]], "quoted array");
  assert.deepEqual(lisp.read("'(a b (c (d)))"), ["'quote", ["'a", "'b", ["'c", ["'d"]]]], "quoted nested array");
});

QUnit.test( "math", function(assert) {
  assert.deepEqual(lisp.evil("(+ 1 2)"), 3, "simple add");
  assert.deepEqual(lisp.evil("(+ (+ 1 2) (+ 3 (+ 4 5)))"), 15, "nested add");
  assert.throws(() => lisp.evil("(+ 1 2 3)"), Error, "wrong add args count");
  assert.deepEqual(lisp.evil("(- 1 2)"), -1, "simple sub");
  assert.deepEqual(lisp.evil("(* 100 2)"), 200, "simple mult");
  assert.deepEqual(lisp.evil("(/ 1 2)"), 0.5, "simple div");
});

QUnit.test( "function literals", function(assert) {
  assert.equal(lisp.evil("({x y | (/ (+ x y) 2)} 2 4)"), 3);
});

QUnit.test( "curried functions", function(assert) {
  var curriedAdd = lisp.evil("(+ 1)");

  assert.ok((typeof curriedAdd) === 'function');
  assert.equal(curriedAdd(2), 3);

  var avg = lisp.evil("(def average {x y | (/ (+ x y) 2)})");
  assert.ok((typeof avg) === 'function');
  assert.equal(avg(2, 4), 3);

  var curriedAvg = avg(2);
  assert.ok((typeof curriedAvg) === 'function');
  assert.equal(curriedAvg(4), 3);
});

QUnit.test( "function meta", function(assert) {
  var avg = lisp.evil("(def average {x y | (/ (+ x y) 2)})");
  assert.ok((typeof avg) === 'function');

  assert.deepEqual(lisp.evil("(meta/body average)"), [ [ "'/", [ "'+", "'x", "'y" ], 2 ] ], "function body");
  assert.deepEqual(lisp.evil("(meta/params average)"), [ "'x", "'y" ], "function params");
});

QUnit.test( "def", function(assert) {
  assert.ok(lisp.evil("(def foo 13)"));
  assert.equal(lisp.evil("foo"), 13);

  assert.ok(lisp.evil("(def x '(a b))"));
  assert.ok(lisp.evil("(cons 'f x)"));
  assert.deepEqual(lisp.evil("x"), ["'a", "'b"], "list unchanged");
});

QUnit.test( "quote", function(assert) {
  assert.equal(lisp.evil("'foo"), "'foo");
});

QUnit.test( "lists", function(assert) {
  assert.deepEqual(lisp.evil("(cons 'a nil)"), ["'a"]);
  assert.deepEqual(lisp.evil("(first '(a b c))"), "'a");
  assert.deepEqual(lisp.evil("(rest '(a b c))"), ["'b", "'c"]);
  assert.deepEqual(lisp.evil("(head '(a b c))"), ["'a"]);
  assert.deepEqual(lisp.evil("(list 'a 1 \"foo\" '(b))"), [ "'a", 1, 'foo', [ "'b" ] ]);
  assert.deepEqual(lisp.evil("['a 1 \"foo\" ['b]]"), [ "'a", 1, 'foo', [ "'b" ] ]);

  assert.deepEqual(lisp.evil("(part 2 [1 2 3 4 5 6])"), [ [1, 2], [3, 4], [5, 6] ]);
  assert.deepEqual(lisp.evil("(part 2 [1 2 3 4 5])"), [ [1, 2], [3, 4], [5] ]);
  assert.deepEqual(lisp.evil("(part 3 [1 2 3 4 5 6])"), [ [1, 2, 3], [4, 5, 6] ]);
  assert.deepEqual(lisp.evil("(part 3 [1 2 3 4])"), [ [1, 2, 3], [4] ]);

  assert.deepEqual(lisp.evil("(sort < '(2 9 3 7 5 1))"), [ 1, 2, 3, 5, 7, 9 ], "sorting a list <");
  assert.deepEqual(lisp.evil("(sort {l r | (< (len l) (len r))} '(\"orange\" \"pea\" \"apricot\" \"apple\"))"), [ 'pea', 'apple', 'orange', 'apricot' ], "sorting a list w/ a custon function");
  assert.deepEqual(lisp.evil("(sort {l r | (< (len l) (len r))} '(\"aa\" \"bb\" \"cc\"))"), [ 'aa', 'bb', 'cc' ], "stable sorting");
});

QUnit.test( "strings", function(assert) {
  assert.equal(lisp.evil("(\"foo\" 0)"), 'f', "one arg");
  assert.equal(lisp.evil("(\"foo\" 0 2)"), 'fo', "two args");
  assert.equal(lisp.evil("(str 99 \" bottles of \" 'bee ['r])"), '99 bottles of bee[r]');
});

QUnit.test( "let", function(assert) {
  assert.equal(lisp.evil("(let (x 1) (+ x (* x 2)))"), 3, "let w/ one bind");
  assert.equal(lisp.evil("(let (x 1) (+ x (* x 2)) x)"), 1, "let w/ one bind but multiple body forms");
  assert.equal(lisp.evil("(let (x 3 y 4) (+ (* x 2) (* y 2)))"), 14, "let w/ two binds");
});

QUnit.test( "if", function(assert) {
  assert.equal(lisp.evil("(if (odd? 1) 'a 'b)"), "'a");
  assert.equal(lisp.evil("(if (even? 1) 'a 'b)"), "'b");
  assert.equal(lisp.evil("(if nil 'a 'b)"), "'b");
  assert.equal(lisp.evil("(if undefined 'a 'b)"), "'b");
  assert.equal(lisp.evil("(if #t 'a 'b)"), "'a");
  assert.equal(lisp.evil("(if true 'a 'b)"), "'a");
  assert.equal(lisp.evil("(if #f 'a 'b)"), "'b");
  assert.equal(lisp.evil("(if false 'a 'b)"), "'b");
  assert.equal(lisp.evil("(if [1 2 3] 'a 'b)"), "'a");
  assert.equal(lisp.evil("(if 1 'a 'b)"), "'a");
  assert.equal(lisp.evil("(if 0 'a 'b)"), "'a");
  assert.equal(lisp.evil("(if -1 'a 'b)"), "'a");
  assert.equal(lisp.evil("(if (hash 'a 1) 'a 'b)"), "'a");
  assert.equal(lisp.evil("(if \"a\" 'a 'b)"), "'a");
  assert.equal(lisp.evil("(if 'truthy 'a 'b)"), "'a");
  assert.equal(lisp.evil("(if #t (do 1 2))"), 2);
  assert.equal(lisp.evil("(if #t 1)"), 1);
  assert.equal(lisp.evil("(if #f 1)"), undefined);
  assert.equal(lisp.evil("(if \"\" 'a 'b)"), "'a");
  assert.throws(() => lisp.evil("(if doesnetexist 'a 'b)"), Error, "non-bound var");
});

QUnit.test( "len", function(assert) {
  assert.equal(lisp.evil("(len [1 2 3])"), 3);
  assert.equal(lisp.evil("(len \"abc\")"), 3);
  assert.equal(lisp.evil("(len {a | a})"), 1);
  assert.equal(lisp.evil("(len {})"), 0);
  assert.equal(lisp.evil("(len +)"), 2);
});

QUnit.test( "is?", function(assert) {
  assert.ok(lisp.evil("(is? 'a 'a)"));
  assert.ok(lisp.evil("(is? \"foo\" \"foo\")"));
  assert.ok(lisp.evil("(let (x ['a]) (is? x x))"));
  assert.ok(lisp.evil("(let (x 'c) (or (is? x 'a) (is? x 'b) (is? x 'c)))"));
  assert.notOk(lisp.evil("(is? ['a] ['a])"));
});

QUnit.test( "eqv?", function(assert) {
  assert.ok(lisp.evil("(eqv? ['a] ['a])"));
});

QUnit.test( "comp, juxt, ->", function(assert) {
  assert.deepEqual(lisp.evil("((comp first rest) '(1 2 3))"), 2);
  assert.deepEqual(lisp.evil("((juxt first rest) '(1 2 3))"), [ 1, [ 2, 3 ] ]);
});

QUnit.test( "hash maps", function(assert) {
  assert.deepEqual(lisp.evil("(hash 'x 1 'y 2)"), new Map([["'x", 1], ["'y", 2]]));
  assert.deepEqual(lisp.evil("(let (m (hash 'x 1 'y 2)) (get m 'x))"), 1);
  assert.deepEqual(lisp.evil("(let (m (hash 'x 1 'y 2)) (get m 'a))"), undefined);
  assert.deepEqual(lisp.evil("(let (m (hash 'x 1 'y 2)) (m 'x))"), 1);

  lisp.evil("(def codes (hash \"Boston\" 'bos \"San Francisco\" 'sfo \"Paris\" 'cdg))");
  assert.deepEqual(lisp.evil("(keys codes)"), [ 'Boston', 'San Francisco', 'Paris' ]);
  assert.deepEqual(lisp.evil("(pairs codes)"), [ [ 'Boston', "'bos" ], [ 'San Francisco', "'sfo" ], [ 'Paris', "'cdg" ] ]);
});

QUnit.test( "lists as stacks", function(assert) {
  lisp.evil("(def x '(c a b))");
  assert.deepEqual(lisp.evil("(pop x)"), [ "'a", "'b" ]);
  assert.deepEqual(lisp.evil("x"), [ "'c", "'a", "'b" ]);
  assert.deepEqual(lisp.evil("(push x 'f)"), [ "'f", "'c", "'a", "'b" ]);
  assert.deepEqual(lisp.evil("x"), [ "'c", "'a", "'b" ]);
});

QUnit.test( "apply", function(assert) {
  assert.equal(lisp.evil("(apply + '(1 2))"), 3);

  var p1 = lisp.evil("(apply + '(1))");
  assert.ok((typeof p1) === 'function');

  assert.equal(p1(2), 3);
  assert.equal(lisp.evil("((apply + '(1)) 2)"), 3);
});

/** protocols **/

QUnit.module("protocols", {
  // Extensions patch host prototypes, so undo whatever a test installed (undo is idempotent).
  afterEach: function() {
    lisp.proto.extensions.slice().reverse().forEach(function(e) { e.undo(); });
    lisp.proto.extensions.length = 0;
  }
});

function defContainer() {
  return lisp.evil(`(defprotocol Container "things that hold things"
                      (size [this] "how many")
                      (put [this x] "adds x"))`);
}

QUnit.test( "defprotocol", function(assert) {
  var greet = lisp.evil(`(defprotocol Greet "things that greet"
                           (hello [this] "says hello")
                           (hello-to [this who] "says hello to who"))`);

  assert.equal(greet.name, "Greet");
  assert.deepEqual(greet.methods.map(m => m.name), ["hello", "hello-to"]);
  assert.deepEqual(greet.methods.map(m => m.arity), [1, 2], "arity counts this");

  assert.equal(lisp.evil("(doc Greet)"), "things that greet", "protocol docstring");
  assert.equal(lisp.evil("(doc Greet/hello)"), "says hello", "method docstring");
  assert.equal(lisp.evil("(doc Greet/hello-to)"), "says hello to who");
  assert.strictEqual(lisp.core["'protocols"], undefined, "protocols is not a core word");
  assert.strictEqual(lisp.core["'extension-undo"], undefined, "extension-undo is not a core word");
  assert.ok((typeof lisp.evil("Greet/hello")) === 'function', "methods are namespaced words");

  assert.ok(lisp.evil(`(defprotocol Greet "things that greet, again" (hello [this] "says hello"))`), "redefinition is legal");
  assert.equal(lisp.evil("(doc Greet)"), "things that greet, again");
});

QUnit.test( "defprotocol errors", function(assert) {
  assert.throws(() => lisp.evil(`(defprotocol NoDoc (a [this] "d"))`), /docstring must follow/, "protocol docstring is mandatory");
  assert.throws(() => lisp.evil(`(defprotocol BadDoc "d" (a [this] 5))`), /must look like/, "method docstring must be a string");
  assert.throws(() => lisp.evil(`(defprotocol BadDoc "d" (a [this] b))`), /must look like/, "...not a symbol");
  assert.throws(() => lisp.evil(`(defprotocol TooMany "d" (a [this] "d" "e"))`), /must look like/, "at most one docstring");
  assert.throws(() => lisp.evil(`(defprotocol NoParams "d" (a))`), /must look like/, "params are still required");
  assert.throws(() => lisp.evil(`(defprotocol Dup "d" (a [this] "d") (a [this] "d"))`), /duplicate method a/);
  assert.throws(() => lisp.evil(`(defprotocol NoThis "d" (a [] "d"))`), /target/);
  assert.throws(() => lisp.evil(`(defprotocol BadParam "d" (a [this 1] "d"))`), /must be a symbol/);
  assert.throws(() => lisp.evil(`(defprotocol "Str" "d")`), /name must be a symbol/);
  assert.throws(() => lisp.evil(`(defprotocol first "d" (x [this] "d"))`), /overwrite/, "cannot replace a core word");

  lisp.evil(`(def Taken/word 1)`);
  assert.throws(() => lisp.evil(`(defprotocol Taken "d" (word [this] "d"))`), /overwrite/, "cannot replace any non-protocol binding");
  assert.equal(lisp.evil("Taken/word"), 1, "failed definition changed nothing");
});

QUnit.test( "tags are case-sensitive", function(assert) {
  var tag = (src) => lisp.proto.parseDefProtocol(lisp.read(src)).methods[0].tag;
  assert.equal(tag(`(defprotocol Shout "d" (say [this] "d"))`), "@@Shout/say");
  assert.equal(tag(`(defprotocol SHOUT "d" (say [this] "d"))`), "@@SHOUT/say");

  lisp.evil(`(defprotocol Shout "d" (say [this] "d"))`);
  lisp.evil(`(defprotocol SHOUT "d" (say [this] "d"))`);
  lisp.evil(`(extend-type String Shout (say [this] (str this "!")))`);

  assert.equal(lisp.evil(`(Shout/say "hi")`), "hi!");
  assert.throws(() => lisp.evil(`(SHOUT/say "hi")`), /No implementation/, "SHOUT is a different protocol");
});

QUnit.test( "extend-type", function(assert) {
  defContainer();
  var ext = lisp.evil(`(extend-type Array Container
                         (size [this] (len this))
                         (put [this x] (cons x this)))`);

  assert.equal(ext.type, "Array");
  assert.deepEqual(ext.protocols, ["Container"]);
  assert.deepEqual(ext.tags, ["@@Container/size", "@@Container/put"]);

  assert.equal(lisp.evil("(Container/size [1 2 3])"), 3);
  assert.equal(lisp.evil("(Container/size [9])"), 1);
  assert.deepEqual(lisp.evil("(Container/put [2 3] 1)"), [1, 2, 3]);
  assert.deepEqual(lisp.evil("(Container/put [] 1)"), [1]);
  assert.deepEqual(lisp.evil("[2 3]"), [2, 3], "receiver unchanged");
});

QUnit.test( "extend-type with several protocols and several body forms", function(assert) {
  lisp.evil(`(defprotocol Sized "d" (size [this] "d"))`);
  lisp.evil(`(defprotocol Doubled "d" (twice [this] "d"))`);
  lisp.evil(`(extend-type Number
               Sized (size [this] this)
               Doubled (twice [this] this (* this 2)))`);

  assert.equal(lisp.evil("(Sized/size 7)"), 7);
  assert.equal(lisp.evil("(Doubled/twice 7)"), 14, "the last body form is the value");
});

QUnit.test( "extending core types", function(assert) {
  lisp.evil(`(defprotocol Describe "things that describe themselves" (describe [this] "describes this"))`);
  lisp.evil(`(extend-type Array    Describe (describe [this] (str "array of " (len this))))`);
  lisp.evil(`(extend-type String   Describe (describe [this] (str "string of " (len this))))`);
  lisp.evil(`(extend-type Number   Describe (describe [this] (str "number " (+ this 1))))`);
  lisp.evil(`(extend-type Boolean  Describe (describe [this] (if this "yes" "no")))`);
  lisp.evil(`(extend-type Map      Describe (describe [this] (str "hash of " (len this))))`);
  lisp.evil(`(extend-type Function Describe (describe [this] (str "function of " (len this))))`);

  assert.equal(lisp.evil("(Describe/describe [1 2 3])"), "array of 3");
  assert.equal(lisp.evil(`(Describe/describe "abcd")`), "string of 4");
  assert.equal(lisp.evil("(Describe/describe 41)"), "number 42");
  assert.equal(lisp.evil("(Describe/describe true)"), "yes");
  assert.equal(lisp.evil("(Describe/describe false)"), "no");
  assert.equal(lisp.evil("(Describe/describe (hash 'x 1 'y 2))"), "hash of 2");
  assert.equal(lisp.evil("(Describe/describe +)"), "function of 2", "built-in functions");
  assert.equal(lisp.evil("(Describe/describe {a | a})"), "function of 1", "function literals");
});

QUnit.test( "primitive receivers stay primitive", function(assert) {
  lisp.evil(`(defprotocol Self "things that return themselves" (self [this] "this"))`);
  lisp.evil(`(extend-type String  Self (self [this] this))`);
  lisp.evil(`(extend-type Number  Self (self [this] this))`);
  lisp.evil(`(extend-type Boolean Self (self [this] this))`);

  assert.strictEqual(lisp.evil(`(Self/self "abc")`), "abc");
  assert.strictEqual(lisp.evil("(Self/self 7)"), 7);
  assert.strictEqual(lisp.evil("(Self/self false)"), false, "a boxed false would be truthy");
});

QUnit.test( "dispatch follows the prototype chain", function(assert) {
  lisp.evil(`(defprotocol Kind "classifies things" (kind [this] "the kind of this"))`);
  lisp.evil(`(extend-type Object Kind (kind [this] "object"))`);
  var arrays = lisp.evil(`(extend-type Array Kind (kind [this] "array"))`);

  assert.equal(lisp.evil("(Kind/kind [1 2])"), "array", "most specific wins");
  assert.equal(lisp.evil("(Kind/kind (hash 'a 1))"), "object", "Map inherits from Object");
  assert.equal(lisp.evil(`(Kind/kind "s")`), "object", "so do primitives");
  assert.equal(lisp.evil("(Kind/kind 5)"), "object");

  arrays.undo();
  assert.equal(lisp.evil("(Kind/kind [1 2])"), "object", "undoing falls back to the inherited method");
});

QUnit.test( "null and undefined have no implementations", function(assert) {
  lisp.evil(`(defprotocol Kind "classifies things" (kind [this] "the kind of this"))`);
  lisp.evil(`(extend-type Object Kind (kind [this] "object"))`);

  assert.throws(() => lisp.evil("(Kind/kind js/null)"), /No implementation of method kind of protocol Kind found for: null/);
  assert.throws(() => lisp.evil("(Kind/kind undefined)"), /No implementation/);
  assert.notOk(lisp.evil("(satisfies? Kind js/null)"));
  assert.notOk(lisp.evil("(satisfies? Kind undefined)"));
});

QUnit.test( "protocol words curry", function(assert) {
  lisp.evil(`(defprotocol Range "bounded numbers" (clamp [this lo hi] "limits this to lo..hi"))`);
  lisp.evil(`(extend-type Number Range
               (clamp [this lo hi] (if (< this lo) lo (if (> this hi) hi this))))`);

  assert.equal(lisp.evil("(Range/clamp 15 0 10)"), 10);
  assert.equal(lisp.evil("(Range/clamp -5 0 10)"), 0);
  assert.equal(lisp.evil("(Range/clamp 5 0 10)"), 5);

  assert.ok((typeof lisp.evil("(Range/clamp 15)")) === 'function');
  assert.equal(lisp.evil("((Range/clamp 15) 0 10)"), 10, "curried on the receiver");
  assert.equal(lisp.evil("((Range/clamp 15 0) 10)"), 10, "curried on a bound");
  assert.equal(lisp.evil("(((Range/clamp 15) 0) 10)"), 10, "curried one argument at a time");
  assert.throws(() => lisp.evil("(Range/clamp 1 2 3 4)"), /Too many arguments/);
});

QUnit.test( "protocol words are first-class", function(assert) {
  defContainer();
  lisp.evil(`(extend-type Array Container
               (size [this] (len this))
               (put [this x] (cons x this)))`);

  assert.equal(lisp.evil("((comp Container/size rest) [1 2 3])"), 2);
  assert.deepEqual(lisp.evil("((Container/put [2 3]) 1)"), [1, 2, 3]);
  assert.deepEqual(lisp.evil("(apply Container/put '((2 3) 1))"), [1, 2, 3]);
  assert.deepEqual(
    lisp.evil("(sort {l r | (< (Container/size l) (Container/size r))} '((1 2) (1) (1 2 3)))"),
    [[1], [1, 2], [1, 2, 3]]);
});

QUnit.test( "method bodies close over their environment", function(assert) {
  lisp.evil(`(defprotocol Shift "things that shift" (shift [this] "adds the offset"))`);
  lisp.evil(`(let (offset 100)
               (extend-type Number Shift (shift [this] (+ this offset))))`);

  assert.equal(lisp.evil("(Shift/shift 1)"), 101);
});

QUnit.test( "namespaced words do not collide", function(assert) {
  lisp.evil(`(defprotocol Left  "d" (value [this] "d"))`);
  lisp.evil(`(defprotocol Right "d" (value [this] "d"))`);
  lisp.evil(`(extend-type Array Left  (value [this] "left"))`);
  lisp.evil(`(extend-type Array Right (value [this] "right"))`);

  assert.equal(lisp.evil("(Left/value [1])"), "left");
  assert.equal(lisp.evil("(Right/value [1])"), "right");

  lisp.evil(`(defprotocol Seqy "d" (first [this] "d"))`);
  lisp.evil(`(extend-type Array Seqy (first [this] "not the core first"))`);
  assert.equal(lisp.evil("(Seqy/first [1 2])"), "not the core first");
  assert.equal(lisp.evil("(first '(a b c))"), "'a", "core first is untouched");
});

QUnit.test( "satisfies?", function(assert) {
  defContainer();
  assert.notOk(lisp.evil("(satisfies? Container [1])"), "before extension");

  lisp.evil(`(extend-type Array Container (size [this] (len this)) (put [this x] (cons x this)))`);
  assert.ok(lisp.evil("(satisfies? Container [1])"), "fully extended");
  assert.notOk(lisp.evil("(satisfies? Container 5)"), "other types");

  lisp.evil(`(extend-type Number Container (size [this] this))`);
  assert.notOk(lisp.evil("(satisfies? Container 5)"), "partial extension does not satisfy");
  assert.equal(lisp.evil("(Container/size 7)"), 7, "but the implemented method works");
  assert.throws(() => lisp.evil("(Container/put 7 1)"),
                /No implementation of method put of protocol Container found for: 7/);
});

QUnit.test( "extension cleanup", function(assert) {
  defContainer();
  var extA = lisp.evil(`(extend-type Array Container (size [this] "A") (put [this x] "A"))`);
  var extB = lisp.evil(`(extend-type Array Container (size [this] "B"))`);
  assert.equal(lisp.evil("(Container/size [1])"), "B", "later extension wins");

  extB.undo();
  assert.equal(lisp.evil("(Container/size [1])"), "A", "undo restores the previous method");
  extB.undo();
  assert.equal(lisp.evil("(Container/size [1])"), "A");

  extA.undo();
  assert.throws(() => lisp.evil("(Container/size [1])"), /No implementation/);
  assert.ok(Object.getOwnPropertyNames(Array.prototype).indexOf("@@Container/size") < 0, "tag removed");
});

QUnit.test( "extend-type errors", function(assert) {
  defContainer();

  assert.throws(() => lisp.evil(`(extend-type Array Nope (size [this] 1))`), /unknown protocol Nope/);
  assert.throws(() => lisp.evil(`(extend-type Array Container (nope [this] 1))`), /Container has no method nope/);
  assert.throws(() => lisp.evil(`(extend-type Array Container (size [this extra] 1))`), /takes 1 params, got 2/);
  assert.throws(() => lisp.evil(`(extend-type Nowhere Container (size [this] 1))`), /cannot resolve type Nowhere/);
  assert.throws(() => lisp.evil(`(extend-type Array (size [this] 1))`), /before any protocol name/);
  assert.throws(() => lisp.evil(`(extend-type Array Container 7)`), /unexpected element/);
  assert.throws(() => lisp.evil(`(extend-type "Array" Container (size [this] 1))`), /type must be a symbol/);

  assert.throws(() => lisp.evil("(Container/size [1 2])"), /No implementation/, "failed extensions install nothing");
});

QUnit.test( "protocols interoperate with plain JavaScript", function(assert) {
  defContainer();
  lisp.evil(`(extend-type Array Container (size [this] (len this)) (put [this x] (cons x this)))`);

  // tags are ordinary properties, so JavaScript can call them as methods
  assert.ok((typeof [][ "@@Container/size" ]) === 'function');
  assert.equal([1, 2, 3]["@@Container/size"](), 3);
  assert.deepEqual([2, 3]["@@Container/put"](1), [1, 2, 3]);

  // and they stay out of enumeration
  var keys = [];
  for (var k in [7, 8]) keys.push(k);
  assert.deepEqual(keys, ["0", "1"], "for...in sees no tags");
  assert.deepEqual(Object.keys(Array.prototype).filter(k => k.indexOf("@@") === 0), []);

  // an object that carries the tags itself participates without extend-type
  lisp.core["'duck"] = {
    "@@Container/size": function() { return 42; },
    "@@Container/put":  function(x) { return x; }
  };
  assert.equal(lisp.evil("(Container/size duck)"), 42);
  assert.equal(lisp.evil("(Container/put duck 'x)"), "'x");
  assert.ok(lisp.evil("(satisfies? Container duck)"));
  delete lisp.core["'duck"];
});

QUnit.test( "vectors", function(assert) {
  var v = lisp.evil("[1 2 3]");
  assert.equal(v["@@torilisp/meta"]["torilisp/type"], "vector", "literal is tagged");
  assert.equal(lisp.evil("(list 1 2)")["@@torilisp/meta"], undefined, "list is not");
  assert.deepEqual(Object.keys(v), ["0", "1", "2"], "tag is non-enumerable");
  assert.ok(lisp.evil("(eqv? [1 2] [1 2])"));
});

QUnit.test( "param lists must be vector forms", function(assert) {
  assert.throws(() => lisp.evil(`(defprotocol P "d" (m (this x) "d"))`), /expected a vector form/);
  assert.throws(() => lisp.evil(`(defprotocol P "d" (m [vector x] "d"))`), /expected a vector form/);
});
