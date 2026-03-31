DEFINE VARIABLE REC R41

LET REC = 1
100 SEEK REC
    IF EOF GOTO 900

    MOVE P.bid U.bid 8
    MOVE P.title U.title 100
    MOVE P.link U.link 100
    MOVE P.note U.note 100
    MOVE P.labels U.labels 50
    MOVE P.group U.group 20
    MOVE P.added U.added 10
    PRINT 0

    LET REC = REC + 1
    GOTO 100
900 END
