const { ethers } = require("hardhat");


const main = async () => {

  const [owner] = await ethers.getSigners();
  
  console.log("Owner Address: ", await owner.getAddress());

  const MultiPositionSingleCampaign = await ethers.getContractFactory("MultiPositionSingleCampaign");
  const multiPositionSingleCampaign = await MultiPositionSingleCampaign.deploy();

  await multiPositionSingleCampaign.waitForDeployment();

  console.log("Contract Address: ", await multiPositionSingleCampaign.getAddress());


}


main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })