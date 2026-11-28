export interface MemberDashboardData {
  member: {
    id: number;
    fullName: string;
    phone: string;
    email: string | null;
    status: string;
  };
  room: {
    hasAssignment: boolean;
    assignmentId?: number;
    propertyName?: string;
    startDate?: string;
    floorName: string;
    floorNumber: number;
    roomNumber: string;
    bedNumber: string;
    sharingType?: string;
    agreedMonthlyRent: number;
    rentDueDay: number;
    status?: string;
  };
  rent: {
    hasRecord: boolean;
    hasCurrentMonthRecord?: boolean;
    currentMonth?: string;
    rentRecordId?: number;
    billingPeriod: string;
    dueDate: string;
    totalDue: number;
    amountPaid: number;
    outstandingBalance: number;
    status: string;
  };
  payment: {
    hasPayment: boolean;
    paymentId?: number;
    amount: number;
    paymentMethod?: string;
    transactionReference?: string;
    paymentDate: string | null;
    billingPeriod?: string;
  };
  recentPayments?: Array<{
    id: number;
    amount: number;
    paymentMethod: string;
    transactionReference: string;
    paymentDate: string;
    billingPeriod: string;
    isReversed: boolean;
    status: string;
    hasReceipt: boolean;
  }>;
  complaints: {
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
  };
  recentComplaints?: Array<{
    id: number;
    category: string;
    title: string;
    description: string;
    priority: string;
    status: string;
    roomNumber: string;
    createdAt: string;
    latestUpdate: {
      comment: string;
      authorName: string;
      authorRole: string;
      createdAt: string;
    } | null;
  }>;
  announcements: Array<{
    id: number;
    title: string;
    content: string;
    priority: "LOW" | "NORMAL" | "HIGH" | "URGENT";
    createdAt: string;
    expiresAt: string | null;
  }>;
  recentNotifications?: Array<{
    id: number;
    title: string;
    message: string;
    type: string;
    isRead: boolean;
    actionUrl: string | null;
    createdAt: string;
  }>;
  unreadNotificationsCount: number;
}

export interface MemberProfileData {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  status: string;
  idProofType: string | null;
  idProofNumberMasked: string;
  emergencyContactName: string | null;
  emergencyContactRelation: string | null;
  emergencyContactPhone: string | null;
  joiningDate: string;
  currentRoom: {
    floorName: string;
    floorNumber: number;
    roomNumber: string;
    bedNumber: string;
    sharingType: string;
    agreedMonthlyRent: number;
  } | null;
}

export interface MemberRentRecordDto {
  id: number;
  billingPeriod: string;
  dueDate: string;
  baseRent: number;
  penaltyAmount: number;
  discountAmount: number;
  totalDue: number;
  amountPaid: number;
  outstandingBalance: number;
  status: "PAID" | "PENDING" | "PARTIALLY_PAID" | "OVERDUE";
  createdAt: string;
}

export interface MemberRentListResponse {
  records: MemberRentRecordDto[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface MemberPaymentDto {
  id: number;
  amount: number;
  paymentMethod: string;
  transactionReference: string | null;
  paymentDate: string;
  billingPeriod: string;
  notes: string | null;
  isReversed: boolean;
  reversedAt: string | null;
  reversalReason: string | null;
  hasReceipt: boolean;
  createdAt: string;
}

export interface MemberPaymentsResponse {
  records: MemberPaymentDto[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface MemberComplaintDto {
  id: number;
  category: string;
  title: string;
  description: string;
  priority: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  roomNumber: string;
  resolvedAt: string | null;
  createdAt: string;
  latestUpdate: {
    comment: string;
    createdAt: string;
    authorRole: string;
  } | null;
}

export interface MemberComplaintUpdate {
  id: number;
  comment: string;
  statusTransition: string | null;
  createdAt: string;
  author: {
    name: string;
    role: string;
  };
}

export interface MemberComplaintDetailDto {
  id: number;
  category: string;
  title: string;
  description: string;
  priority: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  roomNumber: string;
  resolvedAt: string | null;
  createdAt: string;
  updates: MemberComplaintUpdate[];
}

export interface MemberComplaintsResponse {
  records: MemberComplaintDto[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreateMemberComplaintPayload {
  category: string;
  title: string;
  description: string;
}
