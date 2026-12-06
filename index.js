const express = require('express');
const cors = require('cors')
const app = express();
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());


const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.qjseg5b.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

async function run() {
    try {
        // Connect the client to the server	(optional starting in v4.7)
        await client.connect();

        const serviceCollection = client.db('festivya-1').collection('services');
        const bookingCollection = client.db('festivya-1').collection('bookings');
        const userCollection = client.db('festivya-1').collection('users');

        app.post('/users', async (req, res) => {
            const { name, email, photo } = req.body;

            if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.trim()) {
                return res.status(400).json({ error: 'Name and email are required' });
            }

            const normalizedEmail = email.trim().toLowerCase();
            const existingUser = await userCollection.findOne({ email: normalizedEmail });
            if (existingUser) {
                return res.status(409).json({ error: 'A user with this email already exists' });
            }

            const user = {
                name: name.trim(),
                email: normalizedEmail,
                ...(typeof photo === 'string' && photo.trim() ? { photo: photo.trim() } : {}),
            };
            const result = await userCollection.insertOne(user);
            return res.status(201).json(result);
        });

        // getservices

        app.get('/services', async (req, res) => {
            const email = req.query.email;
            const query = {};
            if (email) {
                query.providerEmail = email;
            }
            const cursor = serviceCollection.find(query);
            const result = await cursor.toArray()
            res.send(result);
        })

        app.get('/services/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const result = await serviceCollection.findOne(query);
            res.send(result);
        })



        app.get('/bookings', async (req, res) => {
            const { userEmail, providerEmail } = req.query;
            const query = {};

            if (userEmail) query.userEmail = userEmail;
            if (providerEmail) query.providerEmail = providerEmail;

            const result = await bookingCollection.find(query).toArray();
            res.send(result);
        });



        app.post('/services', async (req, res) => {
            const service = req.body;
            const result = await serviceCollection.insertOne(service);
            res.send(result);

        })

        app.post('/bookings', async (req, res) => {
            const booking = req.body;
            const result = await bookingCollection.insertOne(booking);
            res.send(result);

        })

       app.patch('/services/:id', async (req, res) => {
  const { id } = req.params;
  const updatedData = req.body;
  console.log('Updating service', id, 'with:', updatedData);
  const result = await serviceCollection.updateOne(
    { _id: new ObjectId(id) },
    { $set: updatedData }
  );
  console.log('Result:', result);
  res.json(result);
});

        // Update booking status
        app.patch('/bookings/:id', async (req, res) => {
            const { id } = req.params;
            const { serviceStatus } = req.body;

            if (!['pending', 'working', 'completed'].includes(serviceStatus)) {
                return res.status(400).json({ error: 'Invalid status value' });
            }

            try {
                const result = await bookingCollection.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: { serviceStatus } }
                );

                if (result.matchedCount === 0) {
                    return res.status(404).json({ error: 'Booking not found' });
                }

                res.json({ message: 'Service status updated', modifiedCount: result.modifiedCount });
            } catch (error) {
                console.error('Error updating booking status:', error);
                res.status(500).json({ error: 'Internal Server Error' });
            }
        });



        // Delete service
  app.delete('/services/:id', async (req, res) => {
  console.log('Attempting DELETE:', req.params.id);
  if (!ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: 'Invalid ID' });
  }
  const result = await serviceCollection.deleteOne({ _id: new ObjectId(req.params.id) });
  if (result.deletedCount === 0) {
    return res.status(404).json({ error: 'Service not found' });
  }
  res.status(204).send();
});





        // Send a ping to confirm a successful connection
        await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // Ensures that the client will close when you finish/error
        // await client.close();
    }
}
run().catch(console.dir);


app.get('/', (req, res) => {
    res.send('Festivya is running on port')
})

app.listen(port, () => {
    console.log(`Festivya is running on port ${port}`)
})