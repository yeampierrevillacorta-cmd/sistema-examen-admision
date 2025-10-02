# Parallel Exam Evaluation System

This project implements a parallel system for evaluating 50,000 exams efficiently using C with parallel programming techniques (Pthreads and MPI). The system reads exam answers and an answer key from CSV files, evaluates them in parallel, and stores the results in a PostgreSQL database.

## Project Structure

```
ProyectoPP/
├── frontend/            # React app (to be implemented later)
│   ├── src/
│   ├── package.json
│   └── build/
├── backend/             # Python/Node.js API
│   ├── main.py
│   ├── requirements.txt
│   ├── scripts/
│   │   ├── generar_claves.py
│   │   └── generar_examenes.py
├── src/                 # C logic for parallel processing
│   ├── evaluador.c
│   ├── utils.c
│   ├── csv_parser.c
│   ├── db_connector.c
│   └── Makefile
└── data/                # Generated files
```

## Features

- Parallel processing using Pthreads
- Optional MPI implementation for distributed computing
- Python scripts for generating test data
- PostgreSQL database integration
- Performance metrics and timing
- CSV input/output support

## Requirements

- GCC compiler with Pthread support
- PostgreSQL database
- Python 3.x
- libpq development package (for PostgreSQL connections)

## Setup

1. Install required dependencies:

```bash
# Install PostgreSQL development libraries
sudo apt-get install libpq-dev

# Install Python dependencies
pip install -r backend/requirements.txt
```

2. Set up the database:

```bash
python backend/setup_db.py
```

3. Generate test data:

```bash
npm run generate-data
```

4. Build the C program:

```bash
npm run build-c
```

5. Run the evaluation:

```bash
npm run evaluate
```

## Parallel Implementation

The system uses Pthreads to divide the workload among multiple CPU cores. Each thread processes a subset of the exams independently, and the results are combined at the end.

An optional MPI implementation is also provided for distributed computing across multiple nodes.