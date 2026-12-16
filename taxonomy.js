/* One visual vocabulary for the reference guide, personal pages and channels. */
const icons={
 flowering:'flower',conifers:'conifer',ferns:'fern',mosses:'moss',
 mammals:'paw',reptiles:'lizard',birds:'bird',amphibians:'frog',fish:'fish',
 insects:'insect',arachnids:'spider',molluscs:'snail',fungi:'mushroom',
 Plants:'leaf',Animals:'paw',Mammals:'paw',Reptiles:'lizard',Birds:'bird',
 Amphibians:'frog',Fish:'fish',Insects:'insect',Fungi:'mushroom'
};
export const groupIcon=group=>Object.hasOwn(icons,group)?icons[group]:'grid';

export const groupDefs=[['flowering','Plants','Flowering plants'],['conifers','Plants','Gymnosperms'],['ferns','Plants','Ferns'],['mosses','Plants','Mosses'],['mammals','Animals','Mammals'],['reptiles','Animals','Reptiles'],['birds','Animals','Birds'],['amphibians','Animals','Amphibians'],['fish','Animals','Fish'],['insects','Animals','Insects'],['arachnids','Animals','Arachnids'],['molluscs','Animals','Molluscs'],['fungi','Fungi','Fungi']];
