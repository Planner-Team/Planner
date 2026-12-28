import { RequestModal, RequestRegister } from "../models/requestRegister";
import { UserModel } from "../models/user";

export const createRequest = async (requestRegister: RequestRegister) => {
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

export const getRequestByUsername = async (userAuth: string) => {
  try {
    const user = await UserModel.findOne({ username: userAuth });

    const RequestOfUser = await RequestModal.findOne({
      username: userAuth,
    });

    return { code: 200, allRequests: RequestOfUser };
  } catch (err) {
    console.log(err);
    return { code: 503, msg: "general error" };
  }
};
export const getAllRequestByUsername = async (role: string) => {
  try {
    if (role === "admin") {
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

    if (
      userAuth.role == "admin" ||
      userAuth.role == "teamLead" ||
      userAuth.role === "taskAssigner" ||
      userAuth.role === "readonly"
    ) {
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
