// MULTIPASS — User-scoped bookmark statistics and full listing
// Primary: BM (expected column: user_id varchar 40, added via /alter)
// Multi-user: scoped by PARAM.user_id via QUERY; unauthenticated /report
// callers pass PARAM.user_id explicitly.
//
// Pass 1: Count bookmarks by category for this user.
// Pass 2: List all bookmarks with title and group for this user.

OPEN PRIMARY "BM"

QUERY BM INTO mine WHERE user_id EQ PARAM.user_id

LET devcount = 0
LET learncount = 0
LET refcount = 0
LET toolcount = 0
LET total = 0
LET rec = 1

// Pass 1: Count by category
100 READ mine rec
    IF EOF GOTO 200 ;
    LET total = total + 1
    IF EQUAL "Development" mine.group 11 LET devcount = devcount + 1 ;
    IF EQUAL "Learning" mine.group 8 LET learncount = learncount + 1 ;
    IF EQUAL "Reference" mine.group 9 LET refcount = refcount + 1 ;
    IF EQUAL "Tools" mine.group 5 LET toolcount = toolcount + 1 ;
    LET rec = rec + 1
    GOTO 100

// Print statistics (PRINT concat — numbers auto-format)
200 PRINT "Bookmark Statistics"
    PRINT "==================="
    PRINT "Total Bookmarks: " + total
    PRINT "Development:     " + devcount
    PRINT "Learning:        " + learncount
    PRINT "Reference:       " + refcount
    PRINT "Tools:           " + toolcount

    // Pass 2: List all bookmarks, pipe-delimited
    LET rec = 1
300 READ mine rec
    IF EOF END ;
    PRINT mine.title + " | " + mine.group
    LET rec = rec + 1
    GOTO 300
