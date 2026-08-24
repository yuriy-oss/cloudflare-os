import type { RpcStub, RpcTarget } from "cloudflare:workers";

/** A completed Gadget response that should be delivered back to the chat gateway. */
export type GadgetResponse = {
  text: string;
};

/** RPC target provided by the chat gateway for the backend's eventual response. */
export interface ChatGatewayRpcTarget extends RpcTarget {
  /**
   * Deliver the completed Gadget response. Implementations must be idempotent because delivery is
   * at-least-once when response target acknowledgements fail.
   */
  onGadgetResponse(response: GadgetResponse): Promise<void>;
}

/** External message submission accepted by the backend gateway. */
export type SubmitExternalMessageInput = {
  // Selects the Gadgets account used to submit the message.
  // The backend trusts the gateway: supplying this email grants access as that account.
  callerEmail: string;
  // Selects the workspace to create or reuse.
  gadgetKey: string;
  // Selects the chat to create or reuse.
  chatKey: string;
  // Deduplicates the originating message and correlates the response target.
  messageKey: string;
  // Names the workspace if it must be created.
  gadgetTitle: string;
  // User text sent to Gadgets.
  prompt: string;
  // Persistent target invoked when the Gadget response is ready.
  // Either this or callbackUrl must be provided.
  chatGatewayRpcTarget?: RpcStub<ChatGatewayRpcTarget>;
  // Alternative to chatGatewayRpcTarget: a URL that the backend POSTs the response to.
  // Used by gateways that can't hold a live RPC stub (e.g. cross-Worker callbacks that hang).
  // The POST body is JSON: {"text": "response text"}.
  callbackUrl?: string;
  // If set and present in the caller's model list, this model is used instead of the chat's
  // existing model or the caller's account-wide preferred model — e.g. so a gateway can pin its
  // conversations to a specific model regardless of what the user's other chats use, or recover a
  // chat that got stuck on a model whose provider quota ran out.
  preferredModelId?: string;
};

/** Submission result returned by the backend gateway. */
export type SubmitExternalMessageResult =
  | {
      accepted: true;
      chatPath: string;
    }
  | {
      accepted: false;
      // User-facing explanation of an actionable submission rejection.
      message: string;
    };

/** Service binding RPC interface used by chat gateway workers. */
export interface ExternalMessageGateway {
  /** Submit an external chat message for Gadget routing and execution. */
  submitExternalMessage(input: SubmitExternalMessageInput): Promise<SubmitExternalMessageResult>;
}
