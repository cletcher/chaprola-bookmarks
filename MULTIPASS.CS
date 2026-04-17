// MULTIPASS — Bookmark statistics and full listing
// Primary: bookmarks
// Pass 1: Count bookmarks by category
// Pass 2: List all bookmarks with title and group

OPEN PRIMARY "BM"

LET devcount = 0
LET learncount = 0
LET refcount = 0
LET toolcount = 0
LET total = 0
LET rec = 1

// Pass 1: Count by category
100 SEEK rec
    IF EOF GOTO 200 ;
    LET total = total + 1
    MOVE P.group U.200 20
    IF EQUAL "Development" U.200 11 LET devcount = devcount + 1 ;
    IF EQUAL "Learning" U.200 8 LET learncount = learncount + 1 ;
    IF EQUAL "Reference" U.200 9 LET refcount = refcount + 1 ;
    IF EQUAL "Tools" U.200 5 LET toolcount = toolcount + 1 ;
    LET rec = rec + 1
    GOTO 100

// Print statistics
200 MOVE "Bookmark Statistics" U.1 19
    PRINT 0
    MOVE "===================" U.1 19
    PRINT 0
    MOVE BLANKS U.1 40
    PRINT 0
    MOVE "Total Bookmarks: " U.1 17
    PUT total INTO U.18 6 I 0
    PRINT 0
    MOVE "Development: " U.1 13
    PUT devcount INTO U.14 6 I 0
    PRINT 0
    MOVE "Learning: " U.1 10
    PUT learncount INTO U.11 6 I 0
    PRINT 0
    MOVE "Reference: " U.1 11
    PUT refcount INTO U.12 6 I 0
    PRINT 0
    MOVE "Tools: " U.1 7
    PUT toolcount INTO U.8 6 I 0
    PRINT 0
    MOVE BLANKS U.1 40
    PRINT 0

    // Pass 2: List all bookmarks
    LET rec = 1
300 SEEK rec
    IF EOF END ;
    MOVE P.title U.title 100
    MOVE P.group U.group 20
    PRINT 0
    LET rec = rec + 1
    GOTO 300
