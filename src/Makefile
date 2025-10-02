# Makefile for Parallel Exam Evaluator

# Detect OS
ifeq ($(OS),Windows_NT)
    CC = gcc
    RM = del /Q
    EXE = evaluador.exe
    INC_DIR = "C:/msys64/mingw64/include"
    LIB_DIR = "C:/msys64/mingw64/lib"
else
    CC = gcc
    RM = rm -f
    EXE = evaluador
    INC_DIR = /usr/include
    LIB_DIR = /usr/lib
endif

CFLAGS = -Wall -Wextra -pedantic -O2 -pthread -I$(INC_DIR)
LDFLAGS = -L$(LIB_DIR) -lpq -pthread

# Source files
SRCS = evaluador.c utils.c csv_parser.c db_connector.c
OBJS = $(SRCS:.c=.o)

all: $(EXE)

$(EXE): $(OBJS)
	$(CC) -o $@ $(OBJS) $(LDFLAGS)

%.o: %.c
	$(CC) $(CFLAGS) -c $< -o $@

clean:
	$(RM) $(OBJS) $(EXE)

.PHONY: all clean
