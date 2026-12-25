import type { Page, Route } from "@playwright/test";

export type PortalUserKind = "admin" | "vendor" | "resident";

export interface ProcurementMockState {
  nextId: number;
  suppliers: any[];
  products: any[];
  rfqs: any[];
  quotes: any[];
  pos: any[];
  grns: any[];
  invoices: any[];
  campaigns: any[];
  commitments: any[];
  auctionBids: any[];
  calendar: any[];
  performanceEvents: any[];
  financeApplications: any[];
}

export function createInitialProcurementState(): ProcurementMockState {
  const now = new Date().toISOString();
  return {
    nextId: 100,
    suppliers: [
      {
        id: 1,
        businessName: "GreenClean Distributors",
        contactPerson: "Ramesh Kumar",
        mobile: "9876543210",
        email: "sales@greenclean.example",
        gstNumber: "36AABCG1234F1Z5",
        city: "Hyderabad",
        categories: "CLEANING_SUPPLIES,MAINTENANCE",
        verificationStatus: "VERIFIED",
        rating: 4.8,
        reviewCount: 14,
        fulfillmentRate: 98,
        onTimeRate: 96,
        totalOrders: 18,
        active: true,
        communityId: 1,
        createdAt: now,
      },
    ],
    products: [
      {
        id: 10,
        supplierId: 1,
        supplierName: "GreenClean Distributors",
        name: "Pine Floor Disinfectant 5L",
        category: "CLEANING_SUPPLIES",
        unit: "cans",
        wholesalePrice: 420,
        retailPrice: 520,
        moq: 10,
        gstPercent: 18,
        leadTimeDays: 2,
        inStock: true,
        createdAt: now,
      },
    ],
    rfqs: [],
    quotes: [],
    pos: [],
    grns: [],
    invoices: [],
    campaigns: [],
    commitments: [],
    auctionBids: [],
    calendar: [],
    performanceEvents: [
      {
        id: 50,
        supplierId: 1,
        poId: 1,
        rfqId: 1,
        communityId: 1,
        eventType: "DELIVERY_LATE",
        numericValue: 4,
        onTimeFlag: false,
        notes: "Arrived 2 hours past morning gate slot due to rain",
        recordedBy: "Estate Manager",
        createdAt: now,
        supplierResponse: null,
        supplierRespondedAt: null,
      },
    ],
    financeApplications: [],
  };
}

const PORTAL_USERS: Record<PortalUserKind, any> = {
  admin: {
    id: 1,
    userId: "1",
    fullName: "Asha Rao",
    email: "asha.admin@manacommunity.test",
    phone: "9900000001",
    communityId: 1,
    communityName: "Green Meadows Society",
    role: "COMMUNITY_ADMIN",
    roles: ["COMMUNITY_ADMIN"],
    enabledModules: ["ADMIN_HUB", "COMMUNITY_MGMT", "FINANCE_MGMT", "EVENTS", "BOOKINGS", "HELPDESK"],
    permissions: [
      "View Admin",
      "View Admin Dashboard",
      "Manage Communities",
      "View Finance",
      "View Events",
      "View Resource Booking",
      "Manage Tickets",
    ],
    status: "ACTIVE",
  },
  vendor: {
    id: 2,
    userId: "2",
    vendorId: 1,
    fullName: "Ramesh Kumar",
    email: "ramesh@greenclean.example",
    phone: "9876543210",
    communityId: 1,
    communityName: "Green Meadows Society",
    role: "VENDOR",
    roles: ["VENDOR"],
    enabledModules: ["MARKETPLACE", "VENDOR_PORTAL"],
    permissions: [
      "Manage Vendors",
      "View Marketplace",
      "Create Listing",
      "Manage Commerce Inventory",
      "View Commerce Orders",
      "View Commerce Settlements",
    ],
    status: "ACTIVE",
  },
  resident: {
    id: 3,
    userId: "3",
    fullName: "Vikram Mehta",
    email: "vikram.resident@manacommunity.test",
    phone: "9900000003",
    communityId: 1,
    communityName: "Green Meadows Society",
    role: "RESIDENT",
    roles: ["RESIDENT"],
    enabledModules: ["COMMUNITY_FEED", "MARKETPLACE", "EVENTS", "BOOKINGS", "HELPDESK"],
    permissions: ["View Marketplace", "View Events", "View Resource Booking", "View Tickets"],
    status: "ACTIVE",
  },
};

export async function attachProcurementBackend(
  page: Page,
  state: ProcurementMockState,
  userKind: PortalUserKind,
): Promise<void> {
  if (process.env.E2E_USE_LIVE === "1") return;

  const user = PORTAL_USERS[userKind];

  await page.route("**/api/**", async (route: Route) => {
    const req = route.request();
    const method = req.method();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api/, "");
    const body = req.postData() ? (() => { try { return JSON.parse(req.postData()!); } catch { return {}; } })() : {};
    const next = () => ++state.nextId;
    const now = () => new Date().toISOString();

    // Auth & session
    if (path === "/users/me") return route.fulfill({ status: 200, json: user });
    if (path === "/auth/communities") {
      return route.fulfill({
        status: 200,
        json: { communities: [{ communityId: 1, communityName: "Green Meadows Society", roles: user.roles }] },
      });
    }
    if (path === "/auth/switch-community") return route.fulfill({ status: 200, json: { ok: true } });

    // Stats & Analytics
    if (path === "/procurement-hub/stats") {
      const fulfilledSpend = state.pos.filter((p) => p.status === "FULFILLED").reduce((s, p) => s + p.grandTotal, 0);
      return route.fulfill({
        status: 200,
        json: {
          totalRFQs: state.rfqs.length,
          activeRFQs: state.rfqs.filter((r) => ["OPEN", "QUOTES_RECEIVED", "COMPARING"].includes(r.status)).length,
          totalPOs: state.pos.length,
          totalSpend: fulfilledSpend,
          totalSavings: 0,
          activeSuppliers: state.suppliers.filter((s) => s.verificationStatus === "VERIFIED").length,
          avgQuotesPerRFQ: state.rfqs.length ? state.quotes.length / state.rfqs.length : 0,
        },
      });
    }

    // Suppliers
    if (path === "/procurement-hub/suppliers" && method === "GET") {
      const q = (url.searchParams.get("search") || "").toLowerCase();
      const verifiedOnly = url.searchParams.get("verified") === "true";
      const list = state.suppliers.filter((s) => {
        if (verifiedOnly && s.verificationStatus !== "VERIFIED") return false;
        if (q && !s.businessName.toLowerCase().includes(q) && !(s.city || "").toLowerCase().includes(q)) return false;
        return true;
      });
      return route.fulfill({ status: 200, json: list });
    }
    if (path === "/procurement-hub/suppliers" && method === "POST") {
      const created = {
        id: next(),
        ...body,
        verificationStatus: "VERIFIED",
        rating: 0,
        reviewCount: 0,
        fulfillmentRate: 100,
        onTimeRate: 100,
        totalOrders: 0,
        active: true,
        communityId: 1,
        createdAt: now(),
      };
      state.suppliers.unshift(created);
      return route.fulfill({ status: 200, json: created });
    }
    if (path === "/procurement-hub/suppliers/reliability-leaderboard") {
      return route.fulfill({
        status: 200,
        json: state.suppliers.map((s) => ({
          supplierId: s.id,
          supplierName: s.businessName,
          totalDeliveries: s.totalOrders || 1,
          onTimeDeliveries: s.totalOrders || 1,
          onTimeRate: s.onTimeRate,
          fulfillmentRate: s.fulfillmentRate,
          avgQualityScore: 4.5,
          reliabilityScore: 92,
          tier: "EXCELLENT",
        })),
      });
    }
    if (path === "/procurement-hub/products" && method === "GET") {
      const q = (url.searchParams.get("search") || "").toLowerCase();
      return route.fulfill({
        status: 200,
        json: state.products.filter((p) => !q || p.name.toLowerCase().includes(q)),
      });
    }

    // Mana Buddy AI
    if (path === "/procurement-hub/mana-buddy/parse-rfq" && method === "POST") {
      const text = String(body.text || "");
      const qtyMatch = text.match(/(\d+)/);
      const qty = qtyMatch ? Number(qtyMatch[1]) : 50;
      const today = new Date();
      return route.fulfill({
        status: 200,
        json: {
          title: "Monthly Cleaning & Floor Care Supply",
          items: [
            {
              productName: "Concentrated Floor Cleaner",
              category: "CLEANING_SUPPLIES",
              unit: "litres",
              quantity: qty,
              targetPricePerUnit: 190,
            },
          ],
          deliveryLocation: "Block A Store Room",
          quotationDeadline: new Date(today.getTime() + 14 * 86400000).toISOString().slice(0, 10),
          deliveryDeadline: new Date(today.getTime() + 30 * 86400000).toISOString().slice(0, 10),
          estimatedValue: qty * 210,
        },
      });
    }

    // RFQs
    if (path === "/procurement-hub/rfqs" && method === "GET") {
      return route.fulfill({ status: 200, json: state.rfqs });
    }
    if (path === "/procurement-hub/rfqs" && method === "POST") {
      const id = next();
      const rfq = {
        id,
        rfqNumber: `RFQ-1-${id}`,
        title: body.title,
        description: body.description || "",
        status: "DRAFT",
        communityId: 1,
        requestedBy: user.fullName,
        items: (body.items || []).map((it: any, idx: number) => ({ id: id * 10 + idx + 1, ...it })),
        deliveryLocation: body.deliveryLocation || "Society Main Gate",
        deliveryDeadline: body.deliveryDeadline,
        quotationDeadline: body.quotationDeadline,
        estimatedValue: body.estimatedValue ?? null,
        quotesReceived: 0,
        isReverseAuction: false,
        createdAt: now(),
        updatedAt: now(),
      };
      state.rfqs.unshift(rfq);
      return route.fulfill({ status: 200, json: rfq });
    }
    const pubMatch = path.match(/^\/procurement-hub\/rfqs\/(\d+)\/publish$/);
    if (pubMatch && method === "POST") {
      const rfq = state.rfqs.find((r) => r.id === Number(pubMatch[1]));
      if (rfq) rfq.status = "OPEN";
      return route.fulfill({ status: 200, json: rfq });
    }
    const enableAucMatch = path.match(/^\/procurement-hub\/rfqs\/(\d+)\/enable-auction$/);
    if (enableAucMatch && method === "POST") {
      const rfq = state.rfqs.find((r) => r.id === Number(enableAucMatch[1]));
      if (rfq) {
        rfq.isReverseAuction = true;
        rfq.auctionDeadline = body.auctionDeadline;
        rfq.reservePrice = body.reservePrice ?? rfq.estimatedValue ?? null;
        if (rfq.status === "DRAFT") rfq.status = "OPEN";
      }
      return route.fulfill({ status: 200, json: rfq });
    }
    const quotesMatch = path.match(/^\/procurement-hub\/rfqs\/(\d+)\/quotes$/);
    if (quotesMatch && method === "GET") {
      return route.fulfill({ status: 200, json: state.quotes.filter((q) => q.rfqId === Number(quotesMatch[1])) });
    }
    const awardMatch = path.match(/^\/procurement-hub\/rfqs\/(\d+)\/award\/(\d+)$/);
    if (awardMatch && method === "POST") {
      const rfqId = Number(awardMatch[1]);
      const quoteId = Number(awardMatch[2]);
      const rfq = state.rfqs.find((r) => r.id === rfqId);
      const quote = state.quotes.find((q) => q.id === quoteId);
      state.quotes.filter((q) => q.rfqId === rfqId).forEach((q) => {
        q.status = q.id === quoteId ? "AWARDED" : "REJECTED";
      });
      if (rfq) rfq.status = "AWARDED";
      const poId = next();
      const po = {
        id: poId,
        poNumber: `PO-1-${poId}`,
        rfqId,
        rfqNumber: rfq?.rfqNumber,
        supplierId: quote.supplierId,
        supplierName: quote.supplierName,
        status: "SENT",
        items: quote.items,
        subTotal: quote.subTotal,
        gstAmount: quote.gstAmount,
        deliveryCharge: quote.deliveryCharge,
        grandTotal: quote.grandTotal,
        deliveryDeadline: quote.deliveryDate,
        deliveryAddress: rfq?.deliveryLocation || "Society Main Gate",
        paymentTerms: "Net 15",
        createdAt: now(),
        updatedAt: now(),
      };
      state.pos.unshift(po);
      return route.fulfill({ status: 200, json: po });
    }

    // Auctions (Admin)
    if (path === "/procurement-hub/auctions" && method === "GET") {
      const open = state.rfqs
        .filter((r) => r.isReverseAuction && r.status === "OPEN")
        .map((r) => {
          const activeBids = state.auctionBids
            .filter((b) => b.rfqId === r.id && b.status === "ACTIVE")
            .sort((a, b) => a.bidAmount - b.bidAmount);
          return {
            id: r.id,
            rfqNumber: r.rfqNumber,
            title: r.title,
            status: r.status,
            communityId: 1,
            requestedBy: r.requestedBy,
            primaryItem: r.items?.[0]?.productName || r.title,
            deliveryLocation: r.deliveryLocation,
            deliveryDeadline: r.deliveryDeadline,
            quotationDeadline: r.quotationDeadline,
            auctionDeadline: r.auctionDeadline,
            reservePrice: r.reservePrice,
            estimatedValue: r.estimatedValue,
            bidCount: activeBids.length,
            lowestBid: activeBids[0]?.bidAmount ?? null,
            createdAt: r.createdAt,
          };
        });
      return route.fulfill({ status: 200, json: open });
    }
    const aucBidsMatch = path.match(/^\/procurement-hub\/auctions\/(\d+)\/bids$/);
    if (aucBidsMatch && method === "GET") {
      const bids = state.auctionBids
        .filter((b) => b.rfqId === Number(aucBidsMatch[1]) && b.status === "ACTIVE")
        .sort((a, b) => a.bidAmount - b.bidAmount)
        .map((b, i) => ({ ...b, rank: i + 1 }));
      return route.fulfill({ status: 200, json: bids });
    }
    const aucAwardMatch = path.match(/^\/procurement-hub\/auctions\/(\d+)\/bids\/(\d+)\/award$/);
    if (aucAwardMatch && method === "POST") {
      const rfqId = Number(aucAwardMatch[1]);
      const bidId = Number(aucAwardMatch[2]);
      let winner: any = null;
      state.auctionBids.filter((b) => b.rfqId === rfqId).forEach((b) => {
        if (b.id === bidId) { b.status = "AWARDED"; winner = b; }
        else if (b.status === "ACTIVE") b.status = "WITHDRAWN";
      });
      const rfq = state.rfqs.find((r) => r.id === rfqId);
      if (rfq) rfq.status = "AWARDED";
      return route.fulfill({ status: 200, json: winner });
    }

    // Purchase Orders, GRNs & Invoices
    if (path === "/procurement-hub/purchase-orders" && method === "GET") {
      return route.fulfill({ status: 200, json: state.pos });
    }
    const grnMatch = path.match(/^\/procurement-hub\/purchase-orders\/(\d+)\/goods-receipts$/);
    if (grnMatch && method === "GET") {
      return route.fulfill({ status: 200, json: state.grns.filter((g) => g.poId === Number(grnMatch[1])) });
    }
    if (grnMatch && method === "POST") {
      const po = state.pos.find((p) => p.id === Number(grnMatch[1]));
      const id = next();
      const grn = {
        id,
        grnNumber: `GRN-1-${id}`,
        poId: po.id,
        poNumber: po.poNumber,
        supplierId: po.supplierId,
        communityId: 1,
        receivedQuantity: body.receivedQuantity ?? 0,
        rejectedQuantity: body.rejectedQuantity ?? 0,
        deliveryChallan: body.deliveryChallan,
        status: body.markFulfilled ? "RECEIVED" : "PARTIAL",
        receivedBy: user.fullName,
        receivedAt: now(),
        createdAt: now(),
      };
      state.grns.unshift(grn);
      if (body.markFulfilled) po.status = "FULFILLED";
      return route.fulfill({ status: 200, json: grn });
    }
    const poInvMatch = path.match(/^\/procurement-hub\/purchase-orders\/(\d+)\/invoices$/);
    if (poInvMatch && method === "GET") {
      return route.fulfill({ status: 200, json: state.invoices.filter((i) => i.poId === Number(poInvMatch[1])) });
    }
    if (poInvMatch && method === "POST") {
      const po = state.pos.find((p) => p.id === Number(poInvMatch[1]));
      const inv = {
        id: next(),
        invoiceNumber: body.invoiceNumber,
        poId: po.id,
        poNumber: po.poNumber,
        supplierId: po.supplierId,
        communityId: 1,
        invoiceDate: now().slice(0, 10),
        subTotal: po.subTotal,
        gstAmount: po.gstAmount,
        totalAmount: po.grandTotal,
        paymentVoucherRef: body.paymentVoucherRef,
        status: "PENDING",
        submittedBy: user.fullName,
        createdAt: now(),
        updatedAt: now(),
      };
      state.invoices.unshift(inv);
      return route.fulfill({ status: 200, json: inv });
    }
    const invStatusMatch = path.match(/^\/procurement-hub\/invoices\/(\d+)\/status$/);
    if (invStatusMatch && method === "POST") {
      const inv = state.invoices.find((i) => i.id === Number(invStatusMatch[1]));
      if (inv) {
        inv.status = body.status;
        if (body.status === "PAID") inv.paidAt = now();
      }
      return route.fulfill({ status: 200, json: inv });
    }

    // BulkBuy Campaigns
    if (path === "/procurement-hub/bulk-buy/campaigns" && method === "GET") {
      const list = state.campaigns.map((c) => {
        const mine = state.commitments.find((cm) => cm.campaignId === c.id && cm.userId === user.id && cm.status !== "CANCELLED");
        return { ...c, myCommitmentQuantity: mine?.quantity ?? null, myCommitmentId: mine?.id ?? null };
      });
      return route.fulfill({ status: 200, json: list });
    }
    if (path === "/procurement-hub/bulk-buy/campaigns" && method === "POST") {
      const id = next();
      const tier = body.priceTiers?.[0];
      const camp = {
        id,
        title: body.title,
        productName: body.productName,
        category: body.category || "OTHER",
        unit: body.unit || "units",
        minOrderQuantity: body.minOrderQuantity || 100,
        currentQuantity: 0,
        priceTiers: body.priceTiers || [],
        currentEffectivePrice: tier?.pricePerUnit ?? 0,
        retailPrice: body.retailPrice ?? null,
        deadlineDate: body.deadlineDate,
        status: "DRAFT",
        commitmentCount: 0,
        communityId: 1,
        createdBy: user.fullName,
        crossCommunity: Boolean(body.crossCommunity),
        participatingCommunityIds: body.crossCommunity ? "1" : null,
        createdAt: now(),
      };
      state.campaigns.unshift(camp);
      return route.fulfill({ status: 200, json: camp });
    }
    const bbActivateMatch = path.match(/^\/procurement-hub\/bulk-buy\/campaigns\/(\d+)\/activate$/);
    if (bbActivateMatch && method === "POST") {
      const camp = state.campaigns.find((c) => c.id === Number(bbActivateMatch[1]));
      if (camp) camp.status = "ACTIVE";
      return route.fulfill({ status: 200, json: camp });
    }
    const bbCommitMatch = path.match(/^\/procurement-hub\/bulk-buy\/campaigns\/(\d+)\/commit$/);
    if (bbCommitMatch && method === "POST") {
      const camp = state.campaigns.find((c) => c.id === Number(bbCommitMatch[1]));
      const existing = state.commitments.find((cm) => cm.campaignId === camp.id && cm.userId === user.id && cm.status !== "CANCELLED");
      if (existing) {
        camp.currentQuantity -= existing.quantity;
        camp.commitmentCount -= 1;
        existing.status = "CANCELLED";
      }
      const qty = Number(body.quantity || 1);
      const cm = {
        id: next(),
        campaignId: camp.id,
        userId: user.id,
        userName: user.fullName,
        communityId: 1,
        quantity: qty,
        pricePerUnit: camp.currentEffectivePrice,
        totalAmount: qty * (camp.currentEffectivePrice || 0),
        status: "PENDING",
        createdAt: now(),
      };
      state.commitments.unshift(cm);
      camp.currentQuantity += qty;
      camp.commitmentCount += 1;
      if (camp.currentQuantity >= camp.minOrderQuantity) camp.status = "COMMITTED";
      return route.fulfill({ status: 200, json: cm });
    }
    if (bbCommitMatch && method === "DELETE") {
      const camp = state.campaigns.find((c) => c.id === Number(bbCommitMatch[1]));
      const existing = state.commitments.find((cm) => cm.campaignId === camp.id && cm.userId === user.id && cm.status !== "CANCELLED");
      if (existing) {
        existing.status = "CANCELLED";
        camp.currentQuantity = Math.max(0, camp.currentQuantity - existing.quantity);
        camp.commitmentCount = Math.max(0, camp.commitmentCount - 1);
        if (camp.currentQuantity < camp.minOrderQuantity) camp.status = "ACTIVE";
      }
      return route.fulfill({ status: 204, body: "" });
    }

    // Calendar, Reorder & Savings
    if (path === "/procurement-hub/calendar" && method === "GET") {
      return route.fulfill({ status: 200, json: state.calendar });
    }
    if (path === "/procurement-hub/calendar" && method === "POST") {
      const entry = {
        id: next(),
        ...body,
        isActive: true,
        communityId: 1,
        createdBy: user.fullName,
        createdAt: now(),
      };
      state.calendar.unshift(entry);
      return route.fulfill({ status: 200, json: entry });
    }
    const calRfqMatch = path.match(/^\/procurement-hub\/calendar\/(\d+)\/create-rfq$/);
    if (calRfqMatch && method === "POST") {
      const entry = state.calendar.find((c) => c.id === Number(calRfqMatch[1]));
      const id = next();
      const rfq = {
        id,
        rfqNumber: `CAL-1-${id}`,
        title: entry.title,
        status: "OPEN",
        communityId: 1,
        requestedBy: user.fullName,
        items: [{ id: id * 10, productName: entry.title, category: entry.category, unit: entry.unit, quantity: entry.quantity }],
        deliveryLocation: "Society Main Gate",
        quotationDeadline: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        deliveryDeadline: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        estimatedValue: entry.estimatedBudget ?? null,
        quotesReceived: 0,
        createdAt: now(),
        updatedAt: now(),
      };
      state.rfqs.unshift(rfq);
      return route.fulfill({ status: 200, json: rfq });
    }
    if (path === "/procurement-hub/reorder-suggestions") {
      return route.fulfill({
        status: 200,
        json: state.calendar.map((e) => ({
          calendarEntryId: e.id,
          title: e.title,
          category: e.category,
          unit: e.unit,
          quantity: e.quantity,
          estimatedBudget: e.estimatedBudget,
          nextDueDate: e.nextDueDate,
          daysSinceLastOrder: 25,
          frequency: e.frequency,
          urgency: "URGENT",
        })),
      });
    }
    if (path === "/procurement-hub/savings-dashboard") {
      const totalSpend = state.pos.reduce((s, p) => s + (p.grandTotal || 0), 0);
      const totalSavings = state.pos.length > 0 ? Math.round(totalSpend * 0.12) : 0;
      return route.fulfill({
        status: 200,
        json: {
          totalSavings,
          totalSpend,
          savingsRate: totalSpend > 0 ? 10.7 : 0,
          awardedRFQs: state.rfqs.filter((r) => r.status === "AWARDED").length,
          competitiveBids: state.quotes.length,
          categorySavings: totalSavings > 0 ? [{ category: "CLEANING_SUPPLIES", savings: totalSavings }] : [],
          topSavingsEvents: [],
        },
      });
    }

    // MSME Finance Connect
    if (path === "/procurement-hub/finance/eligibility") {
      const fulfilledPOs = state.pos.filter((p) => p.status === "FULFILLED").length;
      const totalSpend = state.pos.reduce((s, p) => s + (p.grandTotal || 0), 0);
      return route.fulfill({
        status: 200,
        json: {
          ready: fulfilledPOs >= 1,
          fulfilledPOs,
          totalPOs: state.pos.length,
          totalSpend,
          activeSuppliers: state.suppliers.length,
          checks: [
            { label: "Active community procurement workspace", met: true, detail: "Community #1" },
            { label: "Completed purchase orders", met: fulfilledPOs > 0, detail: `${fulfilledPOs} fulfilled POs recorded` },
            { label: "Verified local suppliers onboarded", met: true, detail: `${state.suppliers.length} verified suppliers` },
            { label: "Tracked procurement spend", met: totalSpend > 0, detail: `₹${totalSpend} tracked spend` },
          ],
        },
      });
    }
    if (path === "/procurement-hub/finance/applications" && method === "GET") {
      return route.fulfill({ status: 200, json: state.financeApplications });
    }
    if (path === "/procurement-hub/finance/applications" && method === "POST") {
      const id = next();
      const app = {
        id,
        communityId: 1,
        applicantUserId: user.id,
        applicantName: user.fullName,
        ...body,
        status: "REQUESTED",
        partnerReference: `REF-1-${id}`,
        createdAt: now(),
        updatedAt: now(),
      };
      state.financeApplications.unshift(app);
      return route.fulfill({ status: 200, json: app });
    }

    // Supplier Portal endpoints (/procurement-hub/supplier/*)
    if (path === "/procurement-hub/supplier/me") {
      return route.fulfill({
        status: 200,
        json: state.suppliers.slice(0, 1).map((s) => ({
          id: s.id,
          businessName: s.businessName,
          city: s.city,
          verificationStatus: s.verificationStatus,
          communityId: s.communityId,
        })),
      });
    }
    if (path === "/procurement-hub/supplier/rfqs" && method === "GET") {
      const supId = state.suppliers[0].id;
      const open = state.rfqs
        .filter((r) => ["OPEN", "QUOTES_RECEIVED"].includes(r.status))
        .map((r) => ({
          ...r,
          myQuote: state.quotes.find((q) => q.rfqId === r.id && q.supplierId === supId && q.status !== "WITHDRAWN") || null,
        }));
      return route.fulfill({ status: 200, json: open });
    }
    const supQuoteMatch = path.match(/^\/procurement-hub\/supplier\/rfqs\/(\d+)\/quotes$/);
    if (supQuoteMatch && method === "POST") {
      const rfqId = Number(supQuoteMatch[1]);
      const rfq = state.rfqs.find((r) => r.id === rfqId);
      const sup = state.suppliers[0];
      let subTotal = 0;
      let gstAmount = 0;
      const items = (body.items || []).map((line: any) => {
        const rfqItem = rfq.items.find((i: any) => i.id === line.rfqItemId) || rfq.items[0];
        const qty = line.quantity || rfqItem.quantity;
        const lineTotal = line.pricePerUnit * qty;
        const gstPct = line.gstPercent ?? 18;
        subTotal += lineTotal;
        gstAmount += Math.round(lineTotal * (gstPct / 100) * 100) / 100;
        return {
          rfqItemId: rfqItem.id,
          productName: rfqItem.productName,
          unit: rfqItem.unit,
          quantity: qty,
          pricePerUnit: line.pricePerUnit,
          gstPercent: gstPct,
          totalPrice: lineTotal,
          leadTimeDays: line.leadTimeDays ?? 3,
        };
      });
      const quote = {
        id: next(),
        rfqId,
        rfqNumber: rfq.rfqNumber,
        rfqTitle: rfq.title,
        supplierId: sup.id,
        supplierName: sup.businessName,
        supplierRating: sup.rating,
        status: "SUBMITTED",
        items,
        subTotal,
        gstAmount,
        deliveryCharge: 0,
        grandTotal: subTotal + gstAmount,
        validUntil: body.validUntil,
        deliveryDate: body.deliveryDate,
        createdAt: now(),
      };
      state.quotes.unshift(quote);
      rfq.quotesReceived = (rfq.quotesReceived || 0) + 1;
      if (rfq.status === "OPEN") rfq.status = "QUOTES_RECEIVED";
      return route.fulfill({ status: 200, json: quote });
    }
    if (path === "/procurement-hub/supplier/quotes" && method === "GET") {
      const supId = state.suppliers[0].id;
      return route.fulfill({ status: 200, json: state.quotes.filter((q) => q.supplierId === supId) });
    }
    if (path === "/procurement-hub/supplier/auctions" && method === "GET") {
      const supId = state.suppliers[0].id;
      const open = state.rfqs
        .filter((r) => r.isReverseAuction && ["OPEN", "QUOTES_RECEIVED"].includes(r.status))
        .map((r) => {
          const live = state.auctionBids
            .filter((b) => b.rfqId === r.id && b.status === "ACTIVE")
            .sort((a, b) => a.bidAmount - b.bidAmount);
          const idx = live.findIndex((b) => b.supplierId === supId);
          return {
            rfq: r,
            auctionDeadline: r.auctionDeadline,
            bidCount: live.length,
            lowestBid: live[0]?.bidAmount ?? null,
            myBid: idx >= 0 ? live[idx].bidAmount : null,
            myRank: idx >= 0 ? idx + 1 : null,
            won: state.auctionBids.some((b) => b.rfqId === r.id && b.supplierId === supId && b.status === "AWARDED"),
          };
        });
      return route.fulfill({ status: 200, json: open });
    }
    const supBidMatch = path.match(/^\/procurement-hub\/supplier\/auctions\/(\d+)\/bids$/);
    if (supBidMatch && method === "POST") {
      const rfqId = Number(supBidMatch[1]);
      const sup = state.suppliers[0];
      state.auctionBids
        .filter((b) => b.rfqId === rfqId && b.supplierId === sup.id && b.status === "ACTIVE")
        .forEach((b) => { b.status = "WITHDRAWN"; });
      state.auctionBids.push({
        id: next(),
        rfqId,
        supplierId: sup.id,
        supplierName: sup.businessName,
        bidAmount: Number(body.bidAmount),
        deliveryDays: body.deliveryDays ?? 3,
        status: "ACTIVE",
        createdAt: now(),
        updatedAt: now(),
      });
      const live = state.auctionBids
        .filter((b) => b.rfqId === rfqId && b.status === "ACTIVE")
        .sort((a, b) => a.bidAmount - b.bidAmount);
      const idx = live.findIndex((b) => b.supplierId === sup.id);
      const rfq = state.rfqs.find((r) => r.id === rfqId);
      return route.fulfill({
        status: 200,
        json: {
          rfq,
          auctionDeadline: rfq?.auctionDeadline,
          bidCount: live.length,
          lowestBid: live[0]?.bidAmount ?? null,
          myBid: idx >= 0 ? live[idx].bidAmount : null,
          myRank: idx >= 0 ? idx + 1 : null,
          won: false,
        },
      });
    }
    if (supBidMatch && method === "DELETE") {
      const rfqId = Number(supBidMatch[1]);
      const supId = state.suppliers[0].id;
      state.auctionBids
        .filter((b) => b.rfqId === rfqId && b.supplierId === supId && b.status === "ACTIVE")
        .forEach((b) => { b.status = "WITHDRAWN"; });
      return route.fulfill({ status: 200, json: { rfq: state.rfqs.find((r) => r.id === rfqId), bidCount: 0, lowestBid: null, myBid: null, myRank: null, won: false } });
    }
    if (path === "/procurement-hub/supplier/purchase-orders" && method === "GET") {
      const supId = state.suppliers[0].id;
      return route.fulfill({ status: 200, json: state.pos.filter((p) => p.supplierId === supId) });
    }
    const supAckMatch = path.match(/^\/procurement-hub\/supplier\/purchase-orders\/(\d+)\/acknowledge$/);
    if (supAckMatch && method === "POST") {
      const po = state.pos.find((p) => p.id === Number(supAckMatch[1]));
      if (po) po.status = "ACKNOWLEDGED";
      return route.fulfill({ status: 200, json: po });
    }
    if (path === "/procurement-hub/supplier/products" && method === "GET") {
      const supId = state.suppliers[0].id;
      return route.fulfill({ status: 200, json: state.products.filter((p) => p.supplierId === supId) });
    }
    if (path === "/procurement-hub/supplier/products" && method === "POST") {
      const sup = state.suppliers[0];
      const prod = {
        id: next(),
        supplierId: sup.id,
        supplierName: sup.businessName,
        ...body,
        gstPercent: body.gstPercent ?? 18,
        leadTimeDays: body.leadTimeDays ?? 3,
        inStock: body.inStock ?? true,
        createdAt: now(),
      };
      state.products.unshift(prod);
      return route.fulfill({ status: 200, json: prod });
    }
    const supProdPutMatch = path.match(/^\/procurement-hub\/supplier\/products\/(\d+)$/);
    if (supProdPutMatch && method === "PUT") {
      const prod = state.products.find((p) => p.id === Number(supProdPutMatch[1]));
      if (prod) Object.assign(prod, body);
      return route.fulfill({ status: 200, json: prod });
    }
    if (path === "/procurement-hub/supplier/performance" && method === "GET") {
      const supId = state.suppliers[0].id;
      return route.fulfill({ status: 200, json: state.performanceEvents.filter((e) => e.supplierId === supId) });
    }
    const supReplyMatch = path.match(/^\/procurement-hub\/supplier\/performance\/(\d+)\/response$/);
    if (supReplyMatch && method === "POST") {
      const ev = state.performanceEvents.find((e) => e.id === Number(supReplyMatch[1]));
      if (ev) {
        ev.supplierResponse = body.response;
        ev.supplierRespondedAt = now();
      }
      return route.fulfill({ status: 200, json: ev });
    }

    // Default fallback for unrelated background calls
    return route.fulfill({ status: 200, json: method === "GET" ? [] : { ok: true } });
  });
}
