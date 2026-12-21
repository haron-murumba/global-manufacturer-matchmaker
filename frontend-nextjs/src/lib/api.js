const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://global-manufacturer-matchmaker.onrender.com"
    : "http://localhost:5000");

export async function apiRequest(endpoint, options = {}) {
  const { headers = {}, timeoutMs, ...config } = options;

  const isFormData =
    typeof FormData !== "undefined" && config.body instanceof FormData;

  const controller = timeoutMs ? new AbortController() : null;
  const timeoutId = controller
    ? setTimeout(() => controller.abort(), timeoutMs)
    : null;

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...config,
      ...(controller ? { signal: controller.signal } : {}),
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...headers,
      },
      cache: "no-store",
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || `Request failed: ${response.status}`);
    }

    return data;
  } catch (error) {
    if (controller?.signal.aborted) {
      throw new Error(`Request timed out after ${timeoutMs / 1000} seconds.`);
    }
    throw error;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

// Projects
export const getProjects = (token) =>
  apiRequest("/api/projects", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const createProject = (formData, token) =>
  apiRequest("/api/projects", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

export const updateProject = (id, formData, token) =>
  apiRequest(`/api/projects/${id}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

export const deleteProject = (id, token) =>
  apiRequest(`/api/projects/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const getCadDownloadLink = (id, token) =>
  apiRequest(`/api/projects/${id}/cad-file`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

// Manufacturers
export const getManufacturers = () =>
  apiRequest("/api/manufacturers/");

// Administrator: get verified manufacturers compatible with a project
export const getRFQManufacturerMatches = (projectId, token) =>
  apiRequest(`/api/rfqs/matches/${projectId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const registerManufacturer = (manufacturer) =>
  apiRequest("/api/manufacturers/", {
    method: "POST",
    body: manufacturer,
  });

export const getManufacturerMatches = (projectId, token) =>
  apiRequest(`/api/manufacturers/match/${projectId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

// Administrator
export const adminLogin = (email, password) =>
  apiRequest("/api/admin/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const getPendingManufacturers = (token) =>
  apiRequest("/api/admin/manufacturers/pending", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const getManufacturerVerificationDocument = (
  manufacturerId,
  documentIndex,
  token
) =>
  apiRequest(
    `/api/admin/manufacturers/${manufacturerId}/verification-documents/${documentIndex}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

export const reviewManufacturer = (
  id,
  decision,
  token,
  additionalDetails = {}
) =>
  apiRequest(`/api/admin/manufacturers/${id}/review`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      decision,
      ...additionalDetails,
    }),
  });

export const reviewManufacturerCapabilityEvidence = (
  manufacturerId,
  documentIndex,
  decision,
  token,
  reviewNotes = ""
) =>
  apiRequest(
    `/api/admin/manufacturers/${manufacturerId}/verification-documents/${documentIndex}/review`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        decision,
        reviewNotes,
      }),
    }
  );

// RFQ management
export const getRFQs = (token) =>
  apiRequest("/api/rfqs", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const createRFQ = (rfqData, token) =>
  apiRequest("/api/rfqs", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(rfqData),
  });

  // Award RFQ to a selected manufacturer (administrator only)
export const awardRFQ = (rfqId, manufacturerId, token) =>
  apiRequest(`/api/rfqs/${rfqId}/award`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ manufacturerId }),
  });

  // Supplier authentication
export const activateManufacturer = (
  contactEmail,
  activationToken,
  password
) =>
  apiRequest("/api/manufacturers/activate", {
    method: "POST",
    body: JSON.stringify({
      contactEmail,
      activationToken,
      password,
    }),
  });

export const manufacturerLogin = (contactEmail, password) =>
  apiRequest("/api/manufacturers/login", {
    method: "POST",
    body: JSON.stringify({
      contactEmail,
      password,
    }),
  });

// Password recovery for customers and suppliers
export const requestPasswordReset = (accountType, email) => {
  const endpoint =
    accountType === "supplier"
      ? "/api/manufacturers/forgot-password"
      : "/api/customers/forgot-password";

  return apiRequest(endpoint, {
    method: "POST",
    body: JSON.stringify({ email }),
  });
};

export const resetAccountPassword = (accountType, token, password) => {
  const endpoint =
    accountType === "supplier"
      ? "/api/manufacturers/reset-password"
      : "/api/customers/reset-password";

  return apiRequest(endpoint, {
    method: "POST",
    body: JSON.stringify({ token, password }),
  });
};

// Supplier RFQs
export const getSupplierRFQs = (token) =>
  apiRequest("/api/rfqs/supplier/my-rfqs", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const submitSupplierQuotation = (
  rfqId,
  manufacturerId,
  quotationData,
  token
) =>
  apiRequest(
    `/api/rfqs/${rfqId}/quotations/${manufacturerId}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(quotationData),
    }
  );

  // Supplier notifications
export const getSupplierNotifications = (token) =>
  apiRequest("/api/notifications", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const markSupplierNotificationRead = (notificationId, token) =>
  apiRequest(`/api/notifications/${notificationId}/read`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const markAllSupplierNotificationsRead = (token) =>
  apiRequest("/api/notifications/read-all", {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

// Generate a manufacturer activation token (administrator only)
export const generateManufacturerActivationToken = (manufacturerId, token) =>
  apiRequest(`/api/admin/manufacturers/${manufacturerId}/activation-token`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  export const getManufacturersAwaitingActivation = (token) =>
  apiRequest("/api/admin/manufacturers/awaiting-activation", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  // Customer authentication
export const customerRegister = (customerData) =>
  apiRequest("/api/customers/register", {
    method: "POST",
    body: JSON.stringify(customerData),
  });

export const customerLogin = (email, password) =>
  apiRequest("/api/customers/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const getCustomerProfile = (token) =>
  apiRequest("/api/customers/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

// Customer projects
export const getCustomerProject = (id, token) =>
  apiRequest(`/api/projects/mine/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const getMyProjects = (token) =>
  apiRequest("/api/projects/mine", {
    timeoutMs: 20000,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const createCustomerProject = (formData, token) =>
  apiRequest("/api/projects/mine", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

export const updateCustomerProject = (id, formData, token) =>
  apiRequest(`/api/projects/mine/${id}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

export const confirmCustomerSpecifications = (id, token) =>
  apiRequest(`/api/projects/mine/${id}/confirm-specifications`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const deleteCustomerProject = (id, token) =>
  apiRequest(`/api/projects/mine/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const getCustomerCadDownloadLink = (id, token) =>
  apiRequest(`/api/projects/mine/${id}/cad-file`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
// Customer RFQ management
export const getCustomerRFQs = (token) =>
  apiRequest("/api/rfqs/customer/my-rfqs", {
    timeoutMs: 20000,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const createCustomerRFQ = (rfqData, token) =>
  apiRequest("/api/rfqs/customer", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(rfqData),
  });

export const awardCustomerRFQ = (rfqId, manufacturerId, token) =>
  apiRequest(`/api/rfqs/customer/${rfqId}/award`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ manufacturerId }),
  });

// Customer notifications
export const getCustomerNotifications = (token) =>
  apiRequest("/api/customer/notifications", {
    timeoutMs: 20000,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const markCustomerNotificationRead = (notificationId, token) =>
  apiRequest(`/api/customer/notifications/${notificationId}/read`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const markAllCustomerNotificationsRead = (token) =>
  apiRequest("/api/customer/notifications/read-all", {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

// Homepage CMS
export const getPublicHomepageContent = () =>
  apiRequest("/api/cms/homepage");

export const getAdminHomepageContent = (token) =>
  apiRequest("/api/cms/admin/homepage", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const saveAdminHomepageDraft = (content, token) =>
  apiRequest("/api/cms/admin/homepage/draft", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ content }),
  });

export const publishAdminHomepageContent = (token) =>
  apiRequest("/api/cms/admin/homepage/publish", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({}),
  });


// Reusable CMS Page Manager
export const getAdminPages = (token) =>
  apiRequest("/api/cms/admin/pages", {
    headers: { Authorization: `Bearer ${token}` },
  });

export const deleteAdminPage = (slug, token) =>
  apiRequest(`/api/cms/admin/pages/${encodeURIComponent(slug)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });

export const getAdminPageDraft = (slug, token) =>
  apiRequest(`/api/cms/admin/pages/${encodeURIComponent(slug)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

export const createAdminPageDraft = (slug, content, token) =>
  apiRequest("/api/cms/admin/pages", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ slug, content }),
  });

export const saveAdminPageDraft = (slug, content, token) =>
  apiRequest(`/api/cms/admin/pages/${encodeURIComponent(slug)}/draft`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ content }),
  });

export const publishAdminPage = (slug, token) =>
  apiRequest(`/api/cms/admin/pages/${encodeURIComponent(slug)}/publish`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({}),
  });

export const unpublishAdminPage = (slug, token) =>
  apiRequest(`/api/cms/admin/pages/${encodeURIComponent(slug)}/unpublish`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({}),
  });


// Blog / Insights CMS
export const getPublicBlogPosts = () =>
  apiRequest("/api/blog/posts");

export const getPublicBlogPost = (slug) =>
  apiRequest(`/api/blog/posts/${encodeURIComponent(slug)}`);

export const getAdminBlogPosts = (token) =>
  apiRequest("/api/blog/admin/posts", {
    headers: { Authorization: `Bearer ${token}` },
  });

export const getAdminBlogPost = (id, token) =>
  apiRequest(`/api/blog/admin/posts/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

export const createAdminBlogPost = (slug, content, token) =>
  apiRequest("/api/blog/admin/posts", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ slug, content }),
  });

export const saveAdminBlogDraft = (id, slug, content, token) =>
  apiRequest(`/api/blog/admin/posts/${encodeURIComponent(id)}/draft`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ slug, content }),
  });

export const publishAdminBlogPost = (id, token) =>
  apiRequest(`/api/blog/admin/posts/${encodeURIComponent(id)}/publish`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({}),
  });

export const unpublishAdminBlogPost = (id, token) =>
  apiRequest(`/api/blog/admin/posts/${encodeURIComponent(id)}/unpublish`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({}),
  });

export const deleteAdminBlogPost = (id, token) =>
  apiRequest(`/api/blog/admin/posts/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
