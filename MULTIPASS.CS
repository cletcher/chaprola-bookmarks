// MULTIPASS — Bookmark statistics and full listing
// Primary: BM
// Pass 1: Count bookmarks by category (compares P.group directly)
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
    IF EQUAL "Development" P.group 11 LET devcount = devcount + 1 ;
    IF EQUAL "Learning" P.group 8 LET learncount = learncount + 1 ;
    IF EQUAL "Reference" P.group 9 LET refcount = refcount + 1 ;
    IF EQUAL "Tools" P.group 5 LET toolcount = toolcount + 1 ;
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
300 SEEK rec
    IF EOF END ;
    PRINT P.title + " | " + P.group
    LET rec = rec + 1
    GOTO 300
