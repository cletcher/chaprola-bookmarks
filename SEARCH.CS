// SEARCH — List bookmarks for the caller, fixed-width format
// Primary: BM (expected column: user_id varchar 40, added via /alter)
// Output: 388-char records (bid|title|link|note|labels|group|added)
//
// Multi-user: scoped by PARAM.user_id auto-injected from chp_user_ tokens.
// Unauthenticated /report callers pass PARAM.user_id explicitly (e.g.
// demo-user) for the public read-only preview.

OPEN PRIMARY "BM"

QUERY BM INTO mine WHERE user_id EQ PARAM.user_id

LET rec = 1
100 READ mine rec
    IF EOF END ;
    MOVE mine.bid U.bid 8
    MOVE mine.title U.title 100
    MOVE mine.link U.link 100
    MOVE mine.note U.note 100
    MOVE mine.labels U.labels 50
    MOVE mine.group U.group 20
    MOVE mine.added U.added 10
    PRINT 0
    LET rec = rec + 1
    GOTO 100
