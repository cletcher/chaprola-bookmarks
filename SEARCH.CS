// SEARCH — List all bookmarks in fixed-width format for frontend parsing
// Primary: bookmarks
// Output: 388-char records (bid|title|link|note|labels|group|added)

OPEN PRIMARY "BM"
LET rec = 1
100 SEEK rec
    IF EOF END ;
    MOVE P.bid U.bid 8
    MOVE P.title U.title 100
    MOVE P.link U.link 100
    MOVE P.note U.note 100
    MOVE P.labels U.labels 50
    MOVE P.group U.group 20
    MOVE P.added U.added 10
    PRINT 0
    LET rec = rec + 1
    GOTO 100
