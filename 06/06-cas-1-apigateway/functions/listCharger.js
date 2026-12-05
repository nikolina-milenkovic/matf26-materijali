const handler = (event) => {
    console.log(event);

    return {
        statusCode: 200,
        body: JSON.stringify({message: "List of chargers"}),
  };

};

export { handler }