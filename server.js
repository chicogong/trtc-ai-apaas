const express = require('express');
const path = require('path');
const morgan = require('morgan');
const cors = require('cors');
const tencentcloud = require("tencentcloud-sdk-nodejs-trtc");
const TLSSigAPIv2 = require('tls-sig-api-v2');
const { sendReq } = require('./capi');
require('dotenv').config();

const TrtcClient = tencentcloud.trtc.v20190722.Client;

const app = express();
app.use(morgan(':method :url :status :res[content-length] - :response-time ms'));
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1m', etag: true }));

// TRTC Configuration from environment variables
const trtcConfig = {
  secretId: process.env.TENCENT_SECRET_ID,
  secretKey: process.env.TENCENT_SECRET_KEY,
  region: process.env.TENCENT_REGION || 'ap-guangzhou',
  endpoint: process.env.TENCENT_ENDPOINT || 'trtc.tencentcloudapi.com',
  sdkAppId: parseInt(process.env.TRTC_SDK_APP_ID || '0'),
  sdkSecretKey: process.env.TRTC_SECRET_KEY,
  expireTime: 86400
};

/**
 * Create a new TRTC client instance
 * @returns {Object} New TRTC client instance
 */
function createTrtcClient() {
  if (!trtcConfig.secretId || !trtcConfig.secretKey) {
    throw new Error('TRTC configuration missing. Please set environment variables.');
  }

  console.log('Creating new TRTC client');

  return new TrtcClient({
    credential: {
      secretId: trtcConfig.secretId,
      secretKey: trtcConfig.secretKey,
    },
    region: trtcConfig.region,
    profile: {
      httpProfile: {
        endpoint: trtcConfig.endpoint,
      },
    },
  });
}

/**
 * Generate user credentials
 * POST /credentials
 */
app.post('/credentials', (req, res) => {
  try {
    if (!trtcConfig.sdkAppId || !trtcConfig.sdkSecretKey) {
      throw new Error('TRTC SDK configuration missing');
    }

    const randomNum = Math.floor(100000 + Math.random() * 900000).toString();
    const userId = `user_${randomNum}`;
    const robotId = `ai_${randomNum}`;
    const roomId = parseInt(randomNum);

    const api = new TLSSigAPIv2.Api(trtcConfig.sdkAppId, trtcConfig.sdkSecretKey);
    const userSig = api.genSig(userId, trtcConfig.expireTime);
    const robotSig = api.genSig(robotId, trtcConfig.expireTime);

    const credentials = {
      sdkAppId: trtcConfig.sdkAppId,
      userSig,
      robotSig,
      userId,
      robotId,
      roomId
    };

    res.json(credentials);
  } catch (error) {
    console.error('Failed to generate user information', error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Handle TRTC-AI server callback
 * POST /callbacks
 */
app.post('/callbacks', (req, res) => {
  try {
    const sdkAppId = req.headers.sdkappid;
    console.log('Received server callback:', {
      time: new Date().toLocaleString(),
      sdkAppId,
      body: req.body
    });
    res.json({ code: 0 });
  } catch (error) {
    console.error('Error in server callback', error);
    res.json({ code: -1, error: error.message });
  }
});

/**
 * POST /interpretation1
 */
app.post('/interpretation1', (req, res) => {
  try {
    const { sdkAppId, roomId, userId, userSig, robotId, robotSig, agentConfig: clientAgentConfig, sttConfig, llmConfig, ttsConfig, experimentalParams } = req.body || {};
    
    // Basic validation for required fields
    if (!sdkAppId || !roomId || !userId || !userSig || !robotId || !robotSig || !clientAgentConfig || !sttConfig || !llmConfig || !ttsConfig || !experimentalParams) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        required: ['sdkAppId', 'roomId', 'userId', 'userSig', 'robotId', 'robotSig', 'agentConfig', 'sttConfig', 'llmConfig', 'ttsConfig', 'experimentalParams']
      });
    }
    
    // Use default client - get first available agent for client creation
    const availableAgentIds = Object.keys(agentConfig);
    const defaultAgentId = availableAgentIds[0];
    
    if (!defaultAgentId) {
      return res.status(500).json({ 
        error: 'No agent configuration available for client creation' 
      });
    }
    
    const client = createClientForAgent(defaultAgentId);
    
    // Prepare API parameters - direct forwarding from frontend
    const params = {
      "SdkAppId": sdkAppId,
      "RoomId": roomId.toString(),
      "AgentConfig": {
        "UserId": robotId,
        "UserSig": robotSig,
        "TargetUserId": userId,
        ...clientAgentConfig
      },
      "STTConfig": sttConfig,
      "LLMConfig": JSON.stringify(llmConfig),
      "TTSConfig": JSON.stringify(ttsConfig),
      "ExperimentalParams": JSON.stringify(experimentalParams)
    };
    
    console.log('Forwarding interpretation request to API');
    
    client.StartAIConversation(params)
      .then(data => {
        res.json({
          ...data,
          userInfo: {
            sdkAppId: sdkAppId,
            roomId: roomId,
            userId: userId,
            userSig: userSig,
            robotId: robotId,
            robotSig: robotSig,
            agent: 'simultaneous_interpreter'
          }
        });
      })
      .catch(err => {
        console.error('Failed to start AI conversation', err);
        return res.status(500).json({ error: err.message });
      });
  } catch (error) {
    console.error('Error in interpretation', error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Start simultaneous interpretation using transcription API
 * POST /interpretation
 */
app.post('/interpretation', async (req, res) => {
  try {
    const requestData = req.body;

    // Validate required parameters
    if (!requestData.SdkAppId || !requestData.RoomId) {
      return res.status(400).json({
        error: 'Missing required parameters: SdkAppId, RoomId'
      });
    }

    const client = createTrtcClient();

    console.log('🌐 Starting simultaneous interpretation:', JSON.stringify(requestData, null, 2));

    const result = await client.StartAITranscription(requestData);
    console.log('✅ Simultaneous interpretation started:', JSON.stringify(result, null, 2));

    res.json({
      TaskId: result.TaskId,
      userInfo: {
        sdkAppId: requestData.SdkAppId,
        roomId: requestData.RoomId,
        userId: requestData.TranscriptionParams?.UserId,
        userSig: requestData.TranscriptionParams?.UserSig,
        robotId: requestData.TranscriptionParams?.TargetUserId
      }
    });
  } catch (error) {
    console.error('❌ Error starting interpretation:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Stop simultaneous interpretation
 * DELETE /interpretation
 */
app.delete('/interpretation', async (req, res) => {
  try {
    const { TaskId } = req.body;

    if (!TaskId) {
      return res.status(400).json({
        error: 'Missing required field: TaskId'
      });
    }

    const client = createTrtcClient();

    console.log('🛑 Stopping interpretation:', { TaskId });

    const data = await client.StopAITranscription({ TaskId });

    console.log('✅ Interpretation stopped successfully');
    res.json(data);
  } catch (error) {
    console.error('❌ Interpretation stop failed:', error.message);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Start AI transcription
 * POST /start-transcription
 */
app.post('/start-transcription', async (req, res) => {
  try {
    const { SdkAppId, RoomId, TranscriptionParams, RecognizeConfig } = req.body;

    if (!SdkAppId || !RoomId || !TranscriptionParams) {
      return res.status(400).json({
        error: 'Missing required fields: SdkAppId, RoomId, TranscriptionParams'
      });
    }

    const client = createTrtcClient();

    const params = {
      SdkAppId,
      RoomId: RoomId.toString(),
      TranscriptionParams
    };

    if (RecognizeConfig) {
      params.RecognizeConfig = RecognizeConfig;
    }

    console.log('🎙️ Starting transcription:', { SdkAppId, RoomId });

    const data = await client.StartAITranscription(params);

    res.json({
      ...data,
      userInfo: {
        sdkAppId: SdkAppId,
        roomId: RoomId,
        userId: TranscriptionParams.UserId,
        robotId: TranscriptionParams.UserId
      }
    });
  } catch (error) {
    console.error('❌ Transcription start failed:', error.message);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Stop AI transcription
 * POST /stop-transcription
 */
app.post('/stop-transcription', async (req, res) => {
  try {
    const { TaskId } = req.body;

    if (!TaskId) {
      return res.status(400).json({
        error: 'Missing required field: TaskId'
      });
    }

    const client = createTrtcClient();

    console.log('🛑 Stopping transcription:', { TaskId });

    const data = await client.StopAITranscription({ TaskId });

    console.log('✅ Transcription stopped successfully');
    res.json(data);
  } catch (error) {
    console.error('❌ Transcription stop failed:', error.message);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Update AI transcription target users
 * POST /transcription
 */
app.post('/transcription', async (req, res) => {
  try {
    const { TaskId, TargetUserIdList } = req.body || {};
    if (!TaskId || !Array.isArray(TargetUserIdList) || TargetUserIdList.length === 0) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['TaskId', 'TargetUserIdList']
      });
    }

    // Prepare request parameters
    const params = {
      TaskId,
      TargetUserIdList
    };

    // Convert parameters to JSON string
    const payload = JSON.stringify(params);

    // Send request
    const apiConfig = {
      secretId: trtcConfig.secretId,
      secretKey: trtcConfig.secretKey,
      host: trtcConfig.endpoint
    };

    console.log(`Sending ModifyAITranscription request for TaskId: ${TaskId}, Users: ${TargetUserIdList.join(',')}`);
    const data = await sendReq(payload, 'UpdateAITranscription', apiConfig, trtcConfig.region);

    // Check for errors in response
    if (data.Response && data.Response.Error) {
      console.error('API returned error:', data.Response.Error);
      return res.status(400).json({
        error: data.Response.Error.Message,
        code: data.Response.Error.Code
      });
    }

    console.log('Successfully updated transcription targets');
    res.json(data.Response || data);
  } catch (error) {
    console.error('Failed to update AI transcription:', error);
    return res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '127.0.0.1';
app.listen(PORT, HOST, () => console.log(`App running at http://${HOST}:${PORT}/`));