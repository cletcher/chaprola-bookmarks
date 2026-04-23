// SEARCH_PUBLIC — anonymous public-demo read of the demo-user seed
// bookmarks. Hardcoded filter: WHERE user_id EQ "demo-user". No PARAM
// dependency, so URL-param spoofing cannot reach private data.
//
// Frontend: anonymous callers hit /report?name=SEARCH_PUBLIC (no auth).
// Logged-in callers use SEARCH (ACL=authenticated) with Bearer attached.
// Full closure of the URL-param-override attack waits on Remo's
// /report PARAM.user_id auto-inject (spec filed 2026-04-23).

OPEN PRIMARY "BM"

QUERY BM INTO mine WHERE user_id EQ "demo-user"

LET rec = 1

PRINT "bid|title|link|labels|group|added|note"

100 READ mine rec
    IF EOF END
    PRINT mine.bid + "|" + mine.title + "|" + mine.link + "|" + mine.labels + "|" + mine.group + "|" + mine.added + "|" + mine.note
    LET rec = rec + 1
    GOTO 100
