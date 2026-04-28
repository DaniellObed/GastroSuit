export enum OrderStatus {
  PENDIENTE = "pendiente",
  COMPLETADO = "completado",
  CANCELADO = "cancelado",
}

export enum PaymentMethod {
  EFECTIVO = "EFECTIVO",
  TARJETA = "TARJETA",
  TRANSFERENCIA = "TRANSFERENCIA",
}

export enum AppRole {
  SUPER_ADMIN = "SUPER_ADMIN",
  ADMIN = "ADMIN",
  MANAGER = "MANAGER",
  ACCOUNTANT = "ACCOUNTANT",
  WAITER = "WAITER",
  CASHIER = "CASHIER",
  KITCHEN = "KITCHEN",
}

export enum UserStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
}
