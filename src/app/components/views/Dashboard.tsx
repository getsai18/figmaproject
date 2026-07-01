import { StatCard } from "../StatCard";
import { OrdersTable } from "../OrdersTable";
import { Clock, CheckCircle, PauseCircle, AlertTriangle } from "lucide-react";

const mockOrders = [
  {
    id: "ORD-2026-0156",
    registeredDate: "2026-05-12",
    deliveryDate: "2026-06-08",
    clientName: "Club Deportivo Águilas",
    status: "en-progreso" as const
  },
  {
    id: "ORD-2026-0158",
    registeredDate: "2026-05-15",
    deliveryDate: "2026-06-10",
    clientName: "Equipo Jaguares FC",
    status: "en-progreso" as const
  },
  {
    id: "ORD-2026-0162",
    registeredDate: "2026-05-18",
    deliveryDate: "2026-06-15",
    clientName: "María González",
    status: "pendiente" as const
  },
  {
    id: "ORD-2026-0165",
    registeredDate: "2026-05-22",
    deliveryDate: "2026-06-18",
    clientName: "Academia Futbol Juvenil",
    status: "en-espera" as const
  },
  {
    id: "ORD-2026-0168",
    registeredDate: "2026-05-25",
    deliveryDate: "2026-06-22",
    clientName: "Carlos Mendoza",
    status: "pendiente" as const
  },
  {
    id: "ORD-2026-0171",
    registeredDate: "2026-05-28",
    deliveryDate: "2026-06-25",
    clientName: "Leones Basket Team",
    status: "en-progreso" as const
  },
  {
    id: "ORD-2026-0173",
    registeredDate: "2026-05-30",
    deliveryDate: "2026-06-28",
    clientName: "Ana Rodríguez",
    status: "pendiente" as const
  },
  {
    id: "ORD-2026-0175",
    registeredDate: "2026-06-01",
    deliveryDate: "2026-06-30",
    clientName: "Titanes Volleyball",
    status: "en-espera" as const
  }
];

export function Dashboard() {
  const getCurrentMonth = () => {
    const months = [
      "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
      "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];
    return months[new Date().getMonth()];
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1>Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Resumen general de pedidos y actividad
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Pendientes"
          value={3}
          icon={Clock}
          color="yellow"
        />
        <StatCard
          title="En Progreso"
          value={3}
          icon={CheckCircle}
          color="blue"
        />
        <StatCard
          title="En Espera"
          value={2}
          icon={PauseCircle}
          color="purple"
        />
        <StatCard
          title="Incidencias"
          value={5}
          icon={AlertTriangle}
          color="red"
          subtitle={getCurrentMonth()}
        />
      </div>

      <OrdersTable orders={mockOrders} />
    </div>
  );
}
