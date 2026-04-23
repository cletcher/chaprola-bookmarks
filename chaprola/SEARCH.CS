// SEARCH — List bookmarks for the caller, pipe-delimited
// Primary: BM (columns: bid, title, link, note, labels, group, added, user_id)
//
// Multi-user: scoped by PARAM.user_id. Unauthenticated callers pass
// "demo-user" explicitly for the public read-only preview.
//
// Optional PARAM.q: when present, filters server-side via CONTAINS on
// title. When blank, returns all the caller's bookmarks.
//
// Output column order: note LAST because note can contain arbitrary
// user text. Frontend parseBookmarks greedy-absorbs the last column.

OPEN PRIMARY "BM"

MOVE PARAM.q U.400 40
IF BLANK U.400 40 GOTO 200
QUERY BM INTO mine WHERE user_id EQ PARAM.user_id AND title CONTAINS PARAM.q
GOTO 300

200 QUERY BM INTO mine WHERE user_id EQ PARAM.user_id

300 LET rec = 1
PRINT "bid|title|link|labels|group|added|note"

400 READ mine rec
    IF EOF END
    PRINT mine.bid + "|" + mine.title + "|" + mine.link + "|" + mine.labels + "|" + mine.group + "|" + mine.added + "|" + mine.note
    LET rec = rec + 1
    GOTO 400
