#ifndef UTILS_H
#define UTILS_H

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifdef _WIN32
#include <windows.h>
#else
#include <unistd.h>
#endif

void free_exams(char **exams, int max_exams);
int export_results_to_csv(char **exams, int *scores, int max_exams, const char *filename);
void print_progress(int current, int total);
int get_num_cores(void);
void log_message(const char *message);

#endif /* UTILS_H */