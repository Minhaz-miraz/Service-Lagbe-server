require('dotenv').config()
const express = require ('express');
const cors = require ('cors');

const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json())

const uri = `mongodb+srv://${process.env.DB_NAME}:${process.env.DB_PASS}@cluster0.olg8f57.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

// Fixed middleware function
const verifyFirebaseToken = async (req, res, next) => {
  const authHeader = req.headers?.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer')) {
    return res.status(401).send({message: 'unauthorized'})
  }
  const token = authHeader.split(' ')[1]; // Fixed: 'spilt' to 'split'
  console.log(token)
  next()
}

async function run() {
  try {
    await client.connect();
    
    const serviceCollection = client.db('Service-Lagbe').collection('services')
    const bookingCollection = client.db('Service-Lagbe').collection('bookings')

    app.post('/bookings', async (req, res) => {
        const bookedServices = req.body;
        const result = await bookingCollection.insertOne(bookedServices);
        res.send(result)
    })

    app.post('/services', async (req, res) => {
        const createdServices = req.body;
        const result = await serviceCollection.insertOne(createdServices);
        res.send(result)
    })

    // Remove authentication middleware for public services endpoint
    app.get('/services', async (req, res) => {
      console.log(req.headers)
      try {
        const services = await serviceCollection.find().toArray();
        res.send(services);
      } catch (error) {
        console.error('Error fetching services:', error);
        res.status(500).send({ error: 'Failed to fetch services' });
      }
    });
   
    app.get('/bookings', verifyFirebaseToken, async (req, res) => {
      const allBookings = await bookingCollection.find().toArray();
      res.send(allBookings);
    });

    app.put('/bookings/:id', verifyFirebaseToken, async (req, res) => {
      const id = req.params.id;
      const query = {_id: new ObjectId(id)};
      const option = {upsert: true}
      const updatedGroup = req.body
      const updateDoc = {
        $set: updatedGroup
      }
      const result = await bookingCollection.updateOne(query, updateDoc, option)
      res.send(result)
    })

    app.delete('/services/:id', verifyFirebaseToken, async (req, res) => {
        const id = req.params.id;
        console.log(id)
        const query = {_id: new ObjectId(id)};
        const result = await serviceCollection.deleteOne(query);
        res.send(result)
    })
  } 
  finally {
    // Connection will be closed when the process ends
  }
}
run().catch(console.dir);

app.get('/', (req, res) => {
  res.send('group server started')
})

app.listen(port, () => {
    console.log(`service server running on port ${port}`)
})