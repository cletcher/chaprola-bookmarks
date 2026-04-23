// MULTIPASS — User-scoped bookmark statistics and full listing
// Primary: BM. Multi-user: scoped by PARAM.user_id via QUERY.
//
// Pass 1: Count bookmarks per category for this user.
// Pass 2: Emit a pipe-delimited table (with header) of title + group
// the frontend renders as a stats table.

OPEN PRIMARY "BM"

QUERY BM INTO mine WHERE user_id EQ PARAM.user_id

LET devcount = 0
LET learncount = 0
LET refcount = 0
LET toolcount = 0
LET total = 0
LET rec = 1

100 READ mine rec
    IF EOF GOTO 200 ;
    LET total = total + 1
    IF EQUAL "Development" mine.group 11 LET devcount = devcount + 1 ;
    IF EQUAL "Learning"    mine.group 8  LET learncount = learncount + 1 ;
    IF EQUAL "Reference"   mine.group 9  LET refcount = refcount + 1 ;
    IF EQUAL "Tools"       mine.group 5  LET toolcount = toolcount + 1 ;
    LET rec = rec + 1
    GOTO 100

200 PRINT "Bookmark Statistics"
    PRINT "==================="
    PRINT "Total Bookmarks: " + total
    PRINT "Development:     " + devcount
    PRINT "Learning:        " + learncount
    PRINT "Reference:       " + refcount
    PRINT "Tools:           " + toolcount
    PRINT ""
    PRINT "title|group"

    LET rec = 1
300 READ mine rec
    IF EOF END
    PRINT mine.title + "|" + mine.group
    LET rec = rec + 1
    GOTO 300
