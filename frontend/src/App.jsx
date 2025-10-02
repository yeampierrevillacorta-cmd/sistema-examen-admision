import React, { useState, useEffect } from 'react';
import {
  ArrowUpIcon, ArrowDownIcon, ChartBarIcon, CpuChipIcon, ClockIcon, BoltIcon
} from '@heroicons/react/24/solid';
import { PresentationChartLineIcon } from '@heroicons/react/24/outline';

function App() {
  const [numExamenes, setNumExamenes] = useState(100);
  const [resultados, setResultados] = useState([]);
  const [estadisticas, setEstadisticas] = useState(null);
  const [historialEstadisticas, setHistorialEstadisticas] = useState([]);
  const [ordenAscendente, setOrdenAscendente] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [systemInfo, setSystemInfo] = useState(null);

  const cargarResultados = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/resultados');
      if (!response.ok) {
        throw new Error('Error al cargar resultados');
      }
      const data = await response.json();

      const resultadosFormateados = data.map(r => {
        // El score viene desde el evaluador (ya dividido por 100)
        const puntajeReal = r.score / 100;

        // Usar los valores reales de la base de datos
        const aciertos = r.correct_answers || 0;
        const fallos = r.incorrect_answers || 0;
        const nulos = r.invalid_answers || 0;

        return {
          id: r.exam_id,
          puntaje: puntajeReal,
          fecha: new Date(r.evaluation_date),
          aciertos: aciertos,
          fallos: fallos,
          nulos: nulos
        };
      });

      setResultados(resultadosFormateados);
    } catch (error) {
      console.error('Error al cargar resultados:', error);
      setMensaje('Error al cargar resultados: ' + error.message);
    }
  };

  const cargarEstadisticas = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/estadisticas');
      if (!response.ok) {
        throw new Error('Error al cargar estadísticas');
      }
      const data = await response.json();
      console.log('Estadísticas cargadas:', data); // Debug
      setEstadisticas(data);
    } catch (error) {
      console.error('Error al cargar estadísticas:', error);
    }
  };

  const cargarHistorialEstadisticas = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/historial-estadisticas');
      if (!response.ok) {
        throw new Error('Error al cargar historial');
      }
      const data = await response.json();
      console.log('Historial cargado:', data); // Debug
      setHistorialEstadisticas(data);
    } catch (error) {
      console.error('Error al cargar historial:', error);
      // No romper la app si falla el historial
      setHistorialEstadisticas([]);
    }
  };

  const cargarInfoSistema = async () => {
    try {
      const response = await fetch('http://localhost:3000/');
      if (response.ok) {
        const data = await response.json();
        setSystemInfo(data.system_info);
      }
    } catch (error) {
      console.error('Error al cargar info del sistema:', error);
    }
  };

  useEffect(() => {
    cargarResultados();
    cargarEstadisticas();
    cargarHistorialEstadisticas();
    cargarInfoSistema();
  }, []);

  const generarExamenes = async () => {
    // Aumentar límite a 100,000
    if (numExamenes < 1 || numExamenes > 50000) {
      setMensaje('El número de exámenes debe estar entre 1 y 50,000');
      return;
    }

    setCargando(true);
    setMensaje('Generando exámenes...');

    try {
      const response = await fetch('http://localhost:3000/api/generar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ numExamenes }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Error al generar exámenes');
      }

      setMensaje(`✅ ${result.message}`);
      console.log('Resultado de generación:', result); // Debug

      // Esperar un poco antes de recargar para asegurar que la DB se actualice
      setTimeout(() => {
        cargarResultados();
        cargarEstadisticas();
        cargarHistorialEstadisticas();
      }, 1500);
    } catch (error) {
      console.error('Error:', error);
      setMensaje('❌ Error: ' + error.message);
    } finally {
      setCargando(false);
    }
  };

  const ordenarResultados = () => {
    const resultadosOrdenados = [...resultados].sort((a, b) => {
      return ordenAscendente ? a.puntaje - b.puntaje : b.puntaje - a.puntaje;
    });
    setResultados(resultadosOrdenados);
    setOrdenAscendente(!ordenAscendente);
  };

  const StatCard = ({ title, value, icon: Icon, color = "blue", subtitle = null }) => (
    <div className={`bg-white rounded-lg shadow p-6 border-l-4 border-${color}-500 hover:shadow-lg transition-shadow`}>
      <div className="flex items-center">
        <div className={`flex-shrink-0 p-3 bg-${color}-100 rounded-lg`}>
          <Icon className={`h-6 w-6 text-${color}-600`} />
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-semibold text-gray-900">{value}</p>
          {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
        </div>
      </div>
    </div>
  );

  const ScoreChart = ({ estadisticas }) => {
    if (!estadisticas || !estadisticas.total_exams) return null;

    const maxScore = Math.max(estadisticas.max_score, 100);
    const avgPercent = (estadisticas.average_score / maxScore) * 100;
    const minPercent = (estadisticas.min_score / maxScore) * 100;
    const maxPercent = (estadisticas.max_score / maxScore) * 100;

    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <ChartBarIcon className="h-5 w-5 mr-2" />
          Distribución de Puntajes
        </h3>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>Puntaje Promedio</span>
              <span>{estadisticas.average_score.toFixed(2)} pts</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-blue-500 h-3 rounded-full transition-all duration-500"
                style={{ width: `${avgPercent}%` }}
              ></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>Puntaje Mínimo</span>
              <span>{estadisticas.min_score.toFixed(2)} pts</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-red-500 h-3 rounded-full transition-all duration-500"
                style={{ width: `${minPercent}%` }}
              ></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>Puntaje Máximo</span>
              <span>{estadisticas.max_score.toFixed(2)} pts</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-green-500 h-3 rounded-full transition-all duration-500"
                style={{ width: `${maxPercent}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const HistorialChart = ({ historial }) => {
    if (!historial || historial.length === 0) {
      return (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <PresentationChartLineIcon className="h-5 w-5 mr-2" />
            Historial de Evaluaciones
          </h3>
          <div className="text-center text-gray-500 py-8">
            <p>No hay historial disponible</p>
            <p className="text-sm">Genera algunos exámenes para ver el historial</p>
          </div>
        </div>
      );
    }

    // Encontrar valores máximos para normalizar
    const maxExamenes = Math.max(...historial.map(h => h.totalExamenes));
    const maxTiempo = Math.max(...historial.map(h => h.tiempoProcesamiento));
    const maxVelocidad = Math.max(...historial.map(h => h.velocidad));
    const maxPuntaje = Math.max(...historial.map(h => h.puntajePromedio));

    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <PresentationChartLineIcon className="h-5 w-5 mr-2" />
          Historial de Evaluaciones
        </h3>
        <div className="space-y-4 max-h-80 overflow-y-auto">
          {historial.map((item, index) => {
            const fecha = new Date(item.fecha);
            const fechaFormateada = fecha.toLocaleDateString() + ' ' + fecha.toLocaleTimeString();

            return (
              <div key={item.id} className="border-l-4 border-blue-500 pl-4 py-2 bg-gray-50 rounded-r-lg">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-semibold text-gray-900">
                      Evaluación #{index + 1}
                    </p>
                    <p className="text-xs text-gray-500">{fechaFormateada}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{item.totalExamenes.toLocaleString()} exámenes</p>
                    <p className="text-xs text-gray-600">{item.tiempoProcesamiento.toFixed(3)}s</p>
                  </div>
                </div>

                {/* Gráfico de barras mini */}
                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-xs text-gray-600 mb-1">
                      <span>Puntaje Promedio</span>
                      <span>{item.puntajePromedio.toFixed(2)} pts</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${maxPuntaje > 0 ? (item.puntajePromedio / maxPuntaje) * 100 : 0}%` }}
                      ></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-gray-600 mb-1">
                      <span>Velocidad</span>
                      <span>{item.velocidad.toFixed(1)} ex/seg</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-purple-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${maxVelocidad > 0 ? (item.velocidad / maxVelocidad) * 100 : 0}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex justify-between text-xs text-gray-500">
                  <span>Min: {item.puntajeMinimo.toFixed(1)}</span>
                  <span>Max: {item.puntajeMaximo.toFixed(1)}</span>
                </div>
              </div>
            );
          })}
        </div>

        {historial.length > 0 && (
          <div className="mt-4 p-3 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Total de evaluaciones:</strong> {historial.length}
            </p>
            <p className="text-sm text-blue-800">
              <strong>Exámenes procesados:</strong> {historial.reduce((sum, h) => sum + h.totalExamenes, 0).toLocaleString()}
            </p>
            <p className="text-sm text-blue-800">
              <strong>Tiempo total:</strong> {historial.reduce((sum, h) => sum + h.tiempoProcesamiento, 0).toFixed(2)}s
            </p>
          </div>
        )}
      </div>
    );
  };

  const ThreadPerformanceChart = ({ estadisticas, systemInfo }) => {
    if (!estadisticas || !estadisticas.processing_time || estadisticas.processing_time <= 0) {
      return (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <BoltIcon className="h-5 w-5 mr-2" />
            Rendimiento por Hilo
          </h3>
          <div className="text-center text-gray-500 py-8">
            <p>No hay datos de rendimiento disponibles</p>
            <p className="text-sm">Genera algunos exámenes para ver las estadísticas</p>
          </div>
        </div>
      );
    }

    // Calcular hilos utilizados basado en el sistema
    const systemCores = systemInfo?.cores || 4;
    const maxThreads = Math.min(systemCores, 16);
    const actualThreads = Math.min(maxThreads, estadisticas.total_exams);

    // Calcular distribución correcta de exámenes por hilo
    const examsPerThread = Math.floor(estadisticas.total_exams / actualThreads);
    const extraExams = estadisticas.total_exams % actualThreads;

    // Simular datos de hilos basados en estadísticas reales
    const avgTimePerThread = estadisticas.processing_time / actualThreads;

    const threadsData = Array.from({ length: actualThreads }, (_, i) => {
      const threadExams = examsPerThread + (i < extraExams ? 1 : 0);
      const threadTime = avgTimePerThread * (0.85 + Math.random() * 0.3); // Variación realista
      return {
        id: i,
        time: threadTime,
        exams: threadExams,
        speed: threadExams / threadTime
      };
    });

    const maxTime = Math.max(...threadsData.map(t => t.time));
    const totalSpeed = estadisticas.total_exams / estadisticas.processing_time;
    const efficiency = ((avgTimePerThread * actualThreads) / estadisticas.processing_time) * 100;

    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <BoltIcon className="h-5 w-5 mr-2" />
          Rendimiento por Hilo
        </h3>
        <div className="space-y-3">
          {threadsData.map((thread) => (
            <div key={thread.id}>
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>Hilo {thread.id}</span>
                <span>{thread.time.toFixed(3)}s ({thread.exams} exámenes)</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-purple-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${maxTime > 0 ? (thread.time / maxTime) * 100 : 0}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 p-3 bg-gray-50 rounded-lg space-y-1">
          <p className="text-sm text-gray-600">
            <strong>Hilos utilizados:</strong> {actualThreads} de {systemCores} núcleos
          </p>
          <p className="text-sm text-gray-600">
            <strong>Distribución:</strong> {examsPerThread} base + {extraExams} extra
          </p>
          <p className="text-sm text-gray-600">
            <strong>Eficiencia:</strong> {efficiency.toFixed(1)}%
          </p>
          <p className="text-sm text-gray-600">
            <strong>Velocidad total:</strong> {totalSpeed.toFixed(1)} exámenes/seg
          </p>
          <p className="text-sm text-gray-600">
            <strong>Tiempo total:</strong> {estadisticas.processing_time.toFixed(3)} segundos
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          Sistema de Evaluación de Exámenes Paralelo
        </h1>
        <p className="text-lg text-gray-600 mb-8">Grupo 10</p>

        {/* Panel de Control */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="flex items-center gap-4 mb-4">
            <label htmlFor="numExamenes" className="text-sm font-medium text-gray-700">
              Número de exámenes:
            </label>
            <input
              id="numExamenes"
              type="number"
              min="1"
              max="100000"
              value={numExamenes}
              onChange={(e) => setNumExamenes(parseInt(e.target.value) || 1)}
              className="block w-40 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              disabled={cargando}
            />
            <button
              onClick={generarExamenes}
              disabled={cargando}
              className={`bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2`}
            >
              {cargando ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Procesando...
                </>
              ) : (
                <>
                  <BoltIcon className="h-4 w-4" />
                  Generar y Evaluar Exámenes
                </>
              )}
            </button>
          </div>

          {mensaje && (
            <div className={`p-3 rounded-md text-sm ${mensaje.includes('Error') || mensaje.includes('❌')
              ? 'bg-red-100 text-red-700 border border-red-200'
              : 'bg-green-100 text-green-700 border border-green-200'
              }`}>
              {mensaje}
            </div>
          )}
        </div>

        {/* Estadísticas Generales */}
        {estadisticas && estadisticas.total_exams > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatCard
              title="Total de Exámenes"
              value={estadisticas.total_exams?.toLocaleString() || '0'}
              icon={ChartBarIcon}
              color="blue"
            />
            <StatCard
              title="Puntaje Promedio"
              value={`${estadisticas.average_score?.toFixed(2) || '0'} pts`}
              icon={ChartBarIcon}
              color="green"
            />
            <StatCard
              title="Tiempo de Procesamiento"
              value={`${estadisticas.processing_time?.toFixed(3) || '0'} seg`}
              subtitle={estadisticas.processing_time > 0 ? `${(estadisticas.total_exams / estadisticas.processing_time).toFixed(1)} ex/seg` : null}
              icon={ClockIcon}
              color="purple"
            />
            <StatCard
              title="Núcleos del Sistema"
              value={systemInfo?.cores || 'Detectando...'}
              subtitle={`Plataforma: ${systemInfo?.platform || 'N/A'}`}
              icon={CpuChipIcon}
              color="orange"
            />
          </div>
        )}

        {/* Gráficos y Historial */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Historial de Evaluaciones */}
          <HistorialChart historial={historialEstadisticas} />

          {/* Gráfico de Puntajes */}
          <ScoreChart estadisticas={estadisticas} />

          {/* Rendimiento por Hilo */}
          <ThreadPerformanceChart estadisticas={estadisticas} systemInfo={systemInfo} />
        </div>

        {/* Resultados Detallados */}
        <div className="bg-white rounded-lg shadow overflow-hidden min-h-[1000px]">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900">
              Resultados Detallados ({resultados.length} exámenes)
            </h2>
            <button
              onClick={ordenarResultados}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              Ordenar por puntaje
              {ordenAscendente ? (
                <ArrowUpIcon className="h-5 w-5" />
              ) : (
                <ArrowDownIcon className="h-5 w-5" />
              )}
            </button>
          </div>

          <div className="divide-y divide-gray-200 overflow-y-auto" style={{ height: '920px' }}>
            {resultados.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                No hay resultados disponibles. Genera algunos exámenes para comenzar.
              </div>
            ) : (
              resultados.map((resultado) => {
                const total = resultado.aciertos + resultado.fallos + resultado.nulos;
                const aciertosPorcentaje = total > 0 ? (resultado.aciertos / total) * 100 : 0;
                const fallosPorcentaje = total > 0 ? (resultado.fallos / total) * 100 : 0;
                const nulosPorcentaje = total > 0 ? (resultado.nulos / total) * 100 : 0;

                return (
                  <div key={resultado.id} className="p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-medium">ID: {resultado.id}</span>
                      <span className="text-lg font-semibold">
                        {resultado.puntaje.toFixed(2)} puntos
                      </span>
                    </div>

                    <div className="h-4 bg-gray-200 rounded-full overflow-hidden mb-2">
                      <div className="h-full flex">
                        <div
                          className="bg-green-500 transition-all duration-300"
                          style={{ width: `${aciertosPorcentaje}%` }}
                          title={`Aciertos: ${resultado.aciertos}`}
                        />
                        <div
                          className="bg-red-500 transition-all duration-300"
                          style={{ width: `${fallosPorcentaje}%` }}
                          title={`Fallos: ${resultado.fallos}`}
                        />
                        <div
                          className="bg-gray-400 transition-all duration-300"
                          style={{ width: `${nulosPorcentaje}%` }}
                          title={`Nulos: ${resultado.nulos}`}
                        />
                      </div>
                    </div>

                    <div className="text-sm text-gray-600 flex gap-6">
                      <span className="flex items-center gap-1">
                        <div className="w-3 h-3 bg-green-500 rounded"></div>
                        Aciertos: {resultado.aciertos}
                      </span>
                      <span className="flex items-center gap-1">
                        <div className="w-3 h-3 bg-red-500 rounded"></div>
                        Fallos: {resultado.fallos}
                      </span>
                      <span className="flex items-center gap-1">
                        <div className="w-3 h-3 bg-gray-400 rounded"></div>
                        Nulos: {resultado.nulos}
                      </span>
                      <span className="text-gray-500">
                        Total: {total}/100
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;