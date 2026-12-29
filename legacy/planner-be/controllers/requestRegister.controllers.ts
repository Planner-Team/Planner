import { RequestModal, RequestRegister } from "../models/requestRegister";
import { isAdmin } from "../utils/permissions";

/** Saves a join request. The username and the status never come from the client. */
export const createRequest = async (
  requestDto: RequestRegister,
  userAuth: Express.User | undefined
) => {
  if (!requestDto || !userAuth) {
    return { code: 400, msg: "Invalid request" };
  }
  const { fullname, workId, role, teamName, cause } = requestDto;
  const requestRegister = {
    fullname,
    workId,
    role,
    teamName,
    cause,
    username: userAuth.username,
    status: "progress" as const,
  };
  const ExistRequest = await RequestModal.find({
    username: requestRegister.username,
  });
  const existRequestsWithoutCancelStatus = ExistRequest.filter(
    (request) => request.status !== "canceld"
  );
  if (existRequestsWithoutCancelStatus.length === 0) {
    try {
      const newRequest = await RequestModal.create(requestRegister);
      return { code: 200, request: newRequest };
    } catch (err) {
      return { code: 500, msg: err };
    }
  } else {
    return { code: 400, msg: "the request already exist" };
  }
};

/** A user sees only their own join request. An admin sees anyone's. */
export const getRequestByUsername = async (
  username: string,
  userAuth: Express.User | undefined
) => {
  try {
    if (!isAdmin(userAuth) && userAuth?.username !== username) {
      return { code: 403, msg: "Forbidden" };
    }
    const RequestOfUser = await RequestModal.findOne({ username });

    return { code: 200, allRequests: RequestOfUser };
  } catch (err) {
    console.log(err);
    return { code: 503, msg: "general error" };
  }
};
export const getAllRequestByUsername = async (
  userAuth: Express.User | undefined
) => {
  try {
    if (isAdmin(userAuth)) {
      const allRequests = await RequestModal.find({});

      return { code: 200, allRequests: allRequests };
    } else {
      return { code: 401, msg: "Forbidden" };
    }
  } catch (err) {
    console.log(err);
    return { code: 503, msg: "general error" };
  }
};

export const updateRequest = async (
  request: RequestRegister,
  userAuth: Express.User | undefined
) => {
  try {
    if (!request._id) {
      return { code: 400, msg: "Invalid request, missing requestRegister id" };
    }
    if (!userAuth) {
      return { code: 400, msg: "Invalid request, missing auth" };
    }
    if (userAuth.role === "admin") {
      const editedRequest = await RequestModal.findByIdAndUpdate(
        request._id,
        request,
        { new: true, runValidators: true }
      );

      return {
        code: 200,
        updateRequest: editedRequest?.toJSON(),
      };
    } else return { code: 403, msg: "Forbidden" };
  } catch (err) {
    return { code: 500, msg: err };
  }
};

export const deleteRequest = async (
  requestId: string,
  userAuth: Express.User | undefined
) => {
  try {
    if (!requestId) {
      return { code: 400, msg: "Invalid request, missing teamId" };
    }
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request" };
    }

    const storedRequest = await RequestModal.findById(requestId);
    if (!storedRequest) {
      return { code: 404, msg: "Request not found" };
    }
    if (isAdmin(userAuth) || storedRequest.username === userAuth.username) {
      await RequestModal.findByIdAndDelete(requestId);
      return {
        code: 200,
        msg: "Delete succesd",
      };
    } else return { code: 403, msg: "Forbidden" };
  } catch (err) {
    return { code: 500, msg: err };
  }
};
