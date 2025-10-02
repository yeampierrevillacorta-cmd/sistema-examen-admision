#include "utils.h"
#include <time.h>

void free_exams(char **exams, int max_exams) {
    for (int i = 0; i < max_exams; i++) {
        if (exams[i] != NULL) {
            free(exams[i]);
        }
    }
    free(exams);
}

int export_results_to_csv(char **exams, int *scores, int max_exams, const char *filename) {
    FILE *fp = fopen(filename, "w");
    if (fp == NULL) {
        return 0;
    }
    
    fprintf(fp, "ID,Score\n");
    
    for (int i = 0; i < max_exams; i++) {
        if (exams[i] != NULL) {
            char exam_id[6];
            strncpy(exam_id, exams[i], 5);
            exam_id[5] = '\0';
            
            fprintf(fp, "%s,%d\n", exam_id, scores[i]);
        }
    }
    
    fclose(fp);
    return 1;
}

void print_progress(int current, int total) {
    const int bar_width = 50;
    float progress = (float)current / total;
    int pos = bar_width * progress;
    
    printf("[");
    for (int i = 0; i < bar_width; i++) {
        if (i < pos) printf("=");
        else if (i == pos) printf(">");
        else printf(" ");
    }
    printf("] %d%%\r", (int)(progress * 100));
    fflush(stdout);
}

int get_num_cores(void) {
#ifdef _WIN32
    SYSTEM_INFO sysinfo;
    GetSystemInfo(&sysinfo);
    return sysinfo.dwNumberOfProcessors;
#else
    return sysconf(_SC_NPROCESSORS_ONLN);
#endif
}

void log_message(const char *message) {
    time_t now;
    time(&now);
    char *time_str = ctime(&now);
    time_str[strlen(time_str) - 1] = '\0';
    
    printf("[%s] %s\n", time_str, message);
}